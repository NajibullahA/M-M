"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireLocationAccess } from "@/lib/admin/context";
import { parseEuroCents } from "@/lib/admin/money";
import type { MenuActionResult } from "@/lib/admin/menu-schema";
import { createAdminClient } from "@/lib/supabase/admin";
import { ALLERGEN_LEGEND } from "@/config/allergens";
import { de } from "@/messages/de";

const MENU_BUCKET = "menu-images";
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const imageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const idSchema = z.string().uuid();
const allergenSchema = z.enum(
  Object.keys(ALLERGEN_LEGEND) as [
    keyof typeof ALLERGEN_LEGEND,
    ...(keyof typeof ALLERGEN_LEGEND)[],
  ],
);

type ItemActionState = MenuActionResult & {
  fieldErrors?: Record<string, string[]>;
};

export const initialItemActionState: ItemActionState = { ok: true };

const itemSchema = z.object({
  locationId: idSchema,
  categoryId: idSchema,
  name: z.string().trim().min(1).max(160),
  itemNumber: z.string().trim().max(30).nullable(),
  description: z.string().trim().max(2000).nullable(),
  priceCents: z.number().int().min(0).max(10_000_000),
  depositCents: z.number().int().min(0).max(1_000_000),
  allergens: z.array(allergenSchema).max(9),
  isAvailable: z.boolean(),
  removeImage: z.boolean(),
});

function parseItemForm(formData: FormData) {
  const priceCents = parseEuroCents(String(formData.get("price") ?? ""));
  const depositCents = parseEuroCents(String(formData.get("deposit") ?? ""));
  const rawNumber = String(formData.get("itemNumber") ?? "").trim();
  const rawDescription = String(formData.get("description") ?? "").trim();
  return itemSchema.safeParse({
    locationId: formData.get("locationId"),
    categoryId: formData.get("categoryId"),
    name: formData.get("name"),
    itemNumber: rawNumber || null,
    description: rawDescription || null,
    priceCents,
    depositCents,
    allergens: formData.getAll("allergens"),
    isAvailable: formData.get("isAvailable") === "on",
    removeImage: formData.get("removeImage") === "on",
  });
}

async function refreshMenu(locationId: string) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("locations")
    .select("slug")
    .eq("id", locationId)
    .maybeSingle();
  revalidatePath("/admin/speisekarte");
  if (data?.slug) revalidatePath(`/bestellen/${data.slug}`);
  revalidatePath("/");
}

async function itemWithAccess(itemId: string) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("menu_items")
    .select("id,location_id,category_id,image_url")
    .eq("id", itemId)
    .maybeSingle();
  if (!data || !(await requireLocationAccess(data.location_id))) return null;
  return data;
}

async function validCategory(locationId: string, categoryId: string) {
  const { data } = await createAdminClient()
    .from("categories")
    .select("id")
    .eq("id", categoryId)
    .eq("location_id", locationId)
    .maybeSingle();
  return Boolean(data);
}

function imageFrom(formData: FormData) {
  const value = formData.get("image");
  return value instanceof File && value.size > 0 ? value : null;
}

async function uploadImage(locationId: string, itemId: string, image: File) {
  if (image.size > MAX_IMAGE_BYTES || !imageTypes.has(image.type)) return null;
  const extension =
    image.type === "image/png"
      ? "png"
      : image.type === "image/jpeg"
        ? "jpg"
        : "webp";
  const path = `${locationId}/${itemId}/${crypto.randomUUID()}.${extension}`;
  const admin = createAdminClient();
  const { error } = await admin.storage.from(MENU_BUCKET).upload(path, image, {
    contentType: image.type,
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) return null;
  return admin.storage.from(MENU_BUCKET).getPublicUrl(path).data.publicUrl;
}

function storagePath(publicUrl: string) {
  try {
    const marker = `/storage/v1/object/public/${MENU_BUCKET}/`;
    const pathname = new URL(publicUrl).pathname;
    const index = pathname.indexOf(marker);
    return index === -1
      ? null
      : decodeURIComponent(pathname.slice(index + marker.length));
  } catch {
    return null;
  }
}

async function removeImageIfUnused(publicUrl: string, excludedItemId: string) {
  const admin = createAdminClient();
  const { count } = await admin
    .from("menu_items")
    .select("id", { count: "exact", head: true })
    .eq("image_url", publicUrl)
    .neq("id", excludedItemId);
  const path = storagePath(publicUrl);
  if ((count ?? 0) === 0 && path)
    await admin.storage.from(MENU_BUCKET).remove([path]);
}

function databaseItem(value: z.infer<typeof itemSchema>) {
  return {
    category_id: value.categoryId,
    name: value.name,
    item_number: value.itemNumber,
    description: value.description,
    price_cents: value.priceCents,
    deposit_cents: value.depositCents,
    allergens: value.allergens.length ? value.allergens : null,
    is_available: value.isAvailable,
  };
}

function invalidItem(
  parsed: ReturnType<typeof parseItemForm>,
): ItemActionState {
  return {
    ok: false,
    message: de.admin.menu.errors.invalid,
    fieldErrors: parsed.success
      ? undefined
      : parsed.error.flatten().fieldErrors,
  };
}

export async function createItemAction(
  _state: ItemActionState,
  formData: FormData,
): Promise<ItemActionState> {
  const parsed = parseItemForm(formData);
  if (!parsed.success) return invalidItem(parsed);
  if (!(await requireLocationAccess(parsed.data.locationId)))
    return { ok: false, message: de.admin.menu.errors.forbidden };
  if (!(await validCategory(parsed.data.locationId, parsed.data.categoryId)))
    return { ok: false, message: de.admin.menu.errors.invalid };
  const admin = createAdminClient();
  const { data: last } = await admin
    .from("menu_items")
    .select("sort_order")
    .eq("category_id", parsed.data.categoryId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { data: item, error } = await admin
    .from("menu_items")
    .insert({
      ...databaseItem(parsed.data),
      location_id: parsed.data.locationId,
      sort_order: (last?.sort_order ?? 0) + 10,
      image_url: null,
    })
    .select("id")
    .single();
  if (error || !item)
    return {
      ok: false,
      message:
        error?.code === "23505"
          ? de.admin.menu.errors.duplicateItem
          : de.admin.menu.errors.failed,
    };
  const image = imageFrom(formData);
  if (image) {
    const imageUrl = await uploadImage(parsed.data.locationId, item.id, image);
    if (!imageUrl) {
      await admin.from("menu_items").delete().eq("id", item.id);
      return { ok: false, message: de.admin.menu.errors.imageFailed };
    }
    const { error: imageUpdateError } = await admin
      .from("menu_items")
      .update({ image_url: imageUrl })
      .eq("id", item.id);
    if (imageUpdateError) {
      await admin.from("menu_items").delete().eq("id", item.id);
      await removeImageIfUnused(imageUrl, item.id);
      return { ok: false, message: de.admin.menu.errors.imageFailed };
    }
  }
  await refreshMenu(parsed.data.locationId);
  redirect(
    `/admin/speisekarte/artikel/${item.id}?branch=${parsed.data.locationId}`,
  );
}

export async function updateItemAction(
  itemId: string,
  _state: ItemActionState,
  formData: FormData,
): Promise<ItemActionState> {
  const id = idSchema.safeParse(itemId);
  const parsed = parseItemForm(formData);
  if (!id.success || !parsed.success) return invalidItem(parsed);
  const existing = await itemWithAccess(id.data);
  if (!existing || existing.location_id !== parsed.data.locationId)
    return { ok: false, message: de.admin.menu.errors.forbidden };
  if (!(await validCategory(existing.location_id, parsed.data.categoryId)))
    return { ok: false, message: de.admin.menu.errors.invalid };
  const image = imageFrom(formData);
  let nextImageUrl = parsed.data.removeImage ? null : existing.image_url;
  if (image) {
    nextImageUrl = await uploadImage(existing.location_id, existing.id, image);
    if (!nextImageUrl)
      return { ok: false, message: de.admin.menu.errors.imageFailed };
  }
  const admin = createAdminClient();
  const { error } = await admin
    .from("menu_items")
    .update({ ...databaseItem(parsed.data), image_url: nextImageUrl })
    .eq("id", existing.id);
  if (error) {
    if (image && nextImageUrl)
      await removeImageIfUnused(nextImageUrl, existing.id);
    return {
      ok: false,
      message:
        error.code === "23505"
          ? de.admin.menu.errors.duplicateItem
          : de.admin.menu.errors.failed,
    };
  }
  if (existing.image_url && existing.image_url !== nextImageUrl) {
    await removeImageIfUnused(existing.image_url, existing.id);
  }
  await refreshMenu(existing.location_id);
  return { ok: true, message: de.admin.menu.itemSaved };
}

export async function toggleItemAvailabilityAction(
  input: unknown,
): Promise<MenuActionResult> {
  const parsed = z
    .object({ itemId: idSchema, available: z.boolean() })
    .safeParse(input);
  if (!parsed.success)
    return { ok: false, message: de.admin.menu.errors.invalid };
  const item = await itemWithAccess(parsed.data.itemId);
  if (!item) return { ok: false, message: de.admin.menu.errors.forbidden };
  const { error } = await createAdminClient()
    .from("menu_items")
    .update({ is_available: parsed.data.available })
    .eq("id", item.id);
  if (error) return { ok: false, message: de.admin.menu.errors.failed };
  await refreshMenu(item.location_id);
  return { ok: true };
}

export async function deleteItemAction(itemId: string) {
  const id = idSchema.safeParse(itemId);
  if (!id.success) return;
  const item = await itemWithAccess(id.data);
  if (!item) return;
  const { error } = await createAdminClient()
    .from("menu_items")
    .delete()
    .eq("id", item.id);
  if (error) return;
  if (item.image_url) await removeImageIfUnused(item.image_url, item.id);
  await refreshMenu(item.location_id);
  redirect(`/admin/speisekarte?branch=${item.location_id}`);
}

export async function duplicateItemAction(
  input: unknown,
): Promise<MenuActionResult> {
  const parsed = z
    .object({
      sourceItemId: idSchema,
      targetLocationId: idSchema,
      targetCategoryId: idSchema,
    })
    .safeParse(input);
  if (!parsed.success)
    return { ok: false, message: de.admin.menu.errors.invalid };
  const sourceAccess = await itemWithAccess(parsed.data.sourceItemId);
  const targetAccess = await requireLocationAccess(
    parsed.data.targetLocationId,
  );
  if (!sourceAccess || !targetAccess)
    return { ok: false, message: de.admin.menu.errors.forbidden };
  if (
    sourceAccess.location_id !== parsed.data.targetLocationId &&
    targetAccess.currentUser.role !== "owner"
  )
    return { ok: false, message: de.admin.menu.errors.forbidden };
  if (
    !(await validCategory(
      parsed.data.targetLocationId,
      parsed.data.targetCategoryId,
    ))
  )
    return { ok: false, message: de.admin.menu.errors.invalid };

  const admin = createAdminClient();
  const { data: source } = await admin
    .from("menu_items")
    .select("*,option_groups(*,options:options!options_group_id_fkey(*))")
    .eq("id", sourceAccess.id)
    .single();
  if (!source) return { ok: false, message: de.admin.menu.errors.failed };
  const { data: copied, error } = await admin
    .from("menu_items")
    .insert({
      location_id: parsed.data.targetLocationId,
      category_id: parsed.data.targetCategoryId,
      name: `${source.name} (${de.admin.menu.copySuffix})`,
      item_number: null,
      description: source.description,
      price_cents: source.price_cents,
      deposit_cents: source.deposit_cents,
      image_url: source.image_url,
      allergens: source.allergens,
      additives: source.additives,
      is_available: source.is_available,
      sort_order: source.sort_order + 1,
    })
    .select("id")
    .single();
  if (error || !copied)
    return { ok: false, message: de.admin.menu.errors.duplicateItem };

  const groupIds = new Map(
    source.option_groups.map((group) => [group.id, crypto.randomUUID()]),
  );
  const optionIds = new Map(
    source.option_groups.flatMap((group) =>
      group.options.map((option) => [option.id, crypto.randomUUID()] as const),
    ),
  );
  const groups = source.option_groups.map((group) => ({
    id: groupIds.get(group.id)!,
    menu_item_id: copied.id,
    name: group.name,
    min_select: group.min_select,
    max_select: group.max_select,
    sort_order: group.sort_order,
    required_if_option_id: null as string | null,
  }));
  const options = source.option_groups.flatMap((group) =>
    group.options.map((option) => ({
      id: optionIds.get(option.id)!,
      group_id: groupIds.get(group.id)!,
      name: option.name,
      price_delta_cents: option.price_delta_cents,
      deposit_cents: option.deposit_cents,
      is_available: option.is_available,
      is_default: option.is_default,
      sort_order: option.sort_order,
    })),
  );
  if (
    groups.length &&
    (await admin.from("option_groups").insert(groups)).error
  ) {
    await admin.from("menu_items").delete().eq("id", copied.id);
    return { ok: false, message: de.admin.menu.errors.failed };
  }
  if (options.length && (await admin.from("options").insert(options)).error) {
    await admin.from("menu_items").delete().eq("id", copied.id);
    return { ok: false, message: de.admin.menu.errors.failed };
  }
  const remapped = groups.map((group) => {
    const sourceGroup = source.option_groups.find(
      (entry) => groupIds.get(entry.id) === group.id,
    )!;
    return {
      ...group,
      required_if_option_id: sourceGroup.required_if_option_id
        ? (optionIds.get(sourceGroup.required_if_option_id) ?? null)
        : null,
    };
  });
  if (
    source.option_groups.some(
      (group) =>
        group.required_if_option_id &&
        !optionIds.get(group.required_if_option_id),
    )
  ) {
    await admin.from("menu_items").delete().eq("id", copied.id);
    return { ok: false, message: de.admin.menu.errors.invalidCondition };
  }
  if (
    remapped.length &&
    (await admin.from("option_groups").upsert(remapped, { onConflict: "id" }))
      .error
  ) {
    await admin.from("menu_items").delete().eq("id", copied.id);
    return { ok: false, message: de.admin.menu.errors.failed };
  }
  await refreshMenu(parsed.data.targetLocationId);
  return { ok: true, id: copied.id };
}
