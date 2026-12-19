"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireLocationAccess } from "@/lib/admin/context";
import {
  applyPercentageToCents,
  parsePercentageBasisPoints,
  parseSignedEuroCents,
} from "@/lib/admin/money";
import {
  categoryNameSchema,
  type MenuActionResult,
} from "@/lib/admin/menu-schema";
import { createAdminClient } from "@/lib/supabase/admin";
import { removeMenuImageIfUnreferenced } from "@/lib/storage/menu-image-references";
import { de } from "@/messages/de";

const idSchema = z.string().uuid();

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

async function categoryWithAccess(categoryId: string) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("categories")
    .select("id,location_id,image_url")
    .eq("id", categoryId)
    .maybeSingle();
  if (!data || !(await requireLocationAccess(data.location_id))) return null;
  return data;
}

export async function createCategoryAction(
  input: unknown,
): Promise<MenuActionResult> {
  const parsed = z
    .object({ locationId: idSchema, name: categoryNameSchema })
    .safeParse(input);
  if (!parsed.success)
    return { ok: false, message: de.admin.menu.errors.invalid };
  if (!(await requireLocationAccess(parsed.data.locationId)))
    return { ok: false, message: de.admin.menu.errors.forbidden };
  const admin = createAdminClient();
  const { data: last } = await admin
    .from("categories")
    .select("sort_order")
    .eq("location_id", parsed.data.locationId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { error } = await admin.from("categories").insert({
    location_id: parsed.data.locationId,
    name: parsed.data.name,
    sort_order: (last?.sort_order ?? 0) + 10,
    is_active: true,
  });
  if (error)
    return {
      ok: false,
      message:
        error.code === "23505"
          ? de.admin.menu.errors.duplicate
          : de.admin.menu.errors.failed,
    };
  await refreshMenu(parsed.data.locationId);
  return { ok: true };
}

export async function renameCategoryAction(
  input: unknown,
): Promise<MenuActionResult> {
  const parsed = z
    .object({ categoryId: idSchema, name: categoryNameSchema })
    .safeParse(input);
  if (!parsed.success)
    return { ok: false, message: de.admin.menu.errors.invalid };
  const category = await categoryWithAccess(parsed.data.categoryId);
  if (!category) return { ok: false, message: de.admin.menu.errors.forbidden };
  const { error } = await createAdminClient()
    .from("categories")
    .update({ name: parsed.data.name })
    .eq("id", category.id);
  if (error) return { ok: false, message: de.admin.menu.errors.duplicate };
  await refreshMenu(category.location_id);
  return { ok: true };
}

export async function toggleCategoryAction(
  input: unknown,
): Promise<MenuActionResult> {
  const parsed = z
    .object({ categoryId: idSchema, active: z.boolean() })
    .safeParse(input);
  if (!parsed.success)
    return { ok: false, message: de.admin.menu.errors.invalid };
  const category = await categoryWithAccess(parsed.data.categoryId);
  if (!category) return { ok: false, message: de.admin.menu.errors.forbidden };
  const { error } = await createAdminClient()
    .from("categories")
    .update({ is_active: parsed.data.active })
    .eq("id", category.id);
  if (error) return { ok: false, message: de.admin.menu.errors.failed };
  await refreshMenu(category.location_id);
  return { ok: true };
}

export async function reorderCategoriesAction(
  input: unknown,
): Promise<MenuActionResult> {
  const parsed = z
    .object({
      locationId: idSchema,
      categoryIds: z.array(idSchema).min(1).max(100),
    })
    .safeParse(input);
  if (
    !parsed.success ||
    new Set(parsed.data?.categoryIds).size !== parsed.data?.categoryIds.length
  )
    return { ok: false, message: de.admin.menu.errors.invalid };
  if (!(await requireLocationAccess(parsed.data.locationId)))
    return { ok: false, message: de.admin.menu.errors.forbidden };
  const admin = createAdminClient();
  const { data } = await admin
    .from("categories")
    .select("id")
    .eq("location_id", parsed.data.locationId);
  if (
    (data?.length ?? 0) !== parsed.data.categoryIds.length ||
    data?.some(({ id }) => !parsed.data.categoryIds.includes(id))
  )
    return { ok: false, message: de.admin.menu.errors.invalid };
  const results = await Promise.all(
    parsed.data.categoryIds.map((id, index) =>
      admin
        .from("categories")
        .update({ sort_order: (index + 1) * 10 })
        .eq("id", id),
    ),
  );
  if (results.some(({ error }) => error))
    return { ok: false, message: de.admin.menu.errors.failed };
  await refreshMenu(parsed.data.locationId);
  return { ok: true };
}

export async function deleteCategoryAction(
  input: unknown,
): Promise<MenuActionResult> {
  const parsed = z
    .object({ categoryId: idSchema, moveToCategoryId: idSchema.nullable() })
    .safeParse(input);
  if (!parsed.success)
    return { ok: false, message: de.admin.menu.errors.invalid };
  const category = await categoryWithAccess(parsed.data.categoryId);
  if (!category) return { ok: false, message: de.admin.menu.errors.forbidden };
  const admin = createAdminClient();
  const { count, error: countError } = await admin
    .from("menu_items")
    .select("id", { count: "exact", head: true })
    .eq("category_id", category.id);
  if (countError) return { ok: false, message: de.admin.menu.errors.failed };
  if ((count ?? 0) > 0) {
    if (!parsed.data.moveToCategoryId)
      return { ok: false, message: de.admin.menu.errors.categoryNotEmpty };
    const { data: target } = await admin
      .from("categories")
      .select("id")
      .eq("id", parsed.data.moveToCategoryId)
      .eq("location_id", category.location_id)
      .neq("id", category.id)
      .maybeSingle();
    if (!target) return { ok: false, message: de.admin.menu.errors.invalid };
    const { error } = await admin
      .from("menu_items")
      .update({ category_id: target.id })
      .eq("category_id", category.id);
    if (error) return { ok: false, message: de.admin.menu.errors.moveConflict };
  }
  const { error } = await admin
    .from("categories")
    .delete()
    .eq("id", category.id);
  if (error) return { ok: false, message: de.admin.menu.errors.failed };
  if (category.image_url) {
    try {
      await removeMenuImageIfUnreferenced(admin, category.image_url, {
        categoryId: category.id,
      });
    } catch (cleanupError) {
      console.error("admin_category_image_cleanup_failure", {
        step: "Kategorie löschen",
        categoryId: category.id,
        error: cleanupError instanceof Error ? cleanupError.name : "UNKNOWN",
      });
    }
  }
  await refreshMenu(category.location_id);
  return { ok: true };
}

export async function bulkCategoryPriceAction(
  input: unknown,
): Promise<MenuActionResult> {
  const parsed = z
    .object({
      categoryId: idSchema,
      mode: z.enum(["percentage", "fixed"]),
      value: z.string().max(30),
    })
    .safeParse(input);
  if (!parsed.success)
    return { ok: false, message: de.admin.menu.errors.invalid };
  const category = await categoryWithAccess(parsed.data.categoryId);
  if (!category) return { ok: false, message: de.admin.menu.errors.forbidden };
  const admin = createAdminClient();
  const { data: items, error } = await admin
    .from("menu_items")
    .select("id,price_cents")
    .eq("category_id", category.id);
  if (error) return { ok: false, message: de.admin.menu.errors.failed };
  const percentage = parsePercentageBasisPoints(parsed.data.value);
  const fixed = parseSignedEuroCents(parsed.data.value);
  if (
    parsed.data.mode === "percentage" &&
    (percentage === null || percentage < -10_000 || percentage > 100_000)
  )
    return { ok: false, message: de.admin.menu.errors.invalidPrice };
  const updates = (items ?? []).map((item) => {
    const price =
      parsed.data.mode === "percentage"
        ? percentage === null
          ? null
          : applyPercentageToCents(item.price_cents, percentage)
        : fixed === null
          ? null
          : item.price_cents + fixed;
    return { id: item.id, price };
  });
  if (
    updates.some(
      ({ price }) => price === null || price < 0 || price > 100_000_000,
    )
  )
    return { ok: false, message: de.admin.menu.errors.invalidPrice };
  const results = await Promise.all(
    updates.map(({ id, price }) =>
      admin.from("menu_items").update({ price_cents: price! }).eq("id", id),
    ),
  );
  if (results.some(({ error: updateError }) => updateError))
    return { ok: false, message: de.admin.menu.errors.failed };
  await refreshMenu(category.location_id);
  return { ok: true };
}
