"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireLocationAccess } from "@/lib/admin/context";
import { parseEuroCents } from "@/lib/admin/money";
import type { MenuActionResult } from "@/lib/admin/menu-schema";
import { createAdminClient } from "@/lib/supabase/admin";
import { de } from "@/messages/de";

const idSchema = z.string().uuid();

async function refreshLocations(locationIds: Iterable<string>) {
  const admin = createAdminClient();
  for (const locationId of new Set(locationIds)) {
    const { data } = await admin
      .from("locations")
      .select("slug")
      .eq("id", locationId)
      .maybeSingle();
    if (data?.slug) revalidatePath(`/bestellen/${data.slug}`);
  }
  revalidatePath("/admin/speisekarte");
}

async function itemAccess(itemId: string) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("menu_items")
    .select("id,location_id")
    .eq("id", itemId)
    .maybeSingle();
  if (!data) return null;
  const access = await requireLocationAccess(data.location_id);
  return access ? { item: data, access } : null;
}

async function groupAccess(groupId: string) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("option_groups")
    .select("id,menu_item_id,menu_items!inner(location_id)")
    .eq("id", groupId)
    .maybeSingle();
  if (!data) return null;
  const access = await requireLocationAccess(data.menu_items.location_id);
  return access ? { group: data, access } : null;
}

export async function saveOptionGroupAction(
  input: unknown,
): Promise<MenuActionResult> {
  const parsed = z
    .object({
      itemId: idSchema,
      groupId: idSchema.nullable(),
      name: z.string().trim().min(1).max(120),
      minSelect: z.number().int().min(0).max(100),
      maxSelect: z.number().int().min(1).max(100),
      requiredIfOptionId: idSchema.nullable(),
    })
    .refine((value) => value.minSelect <= value.maxSelect)
    .safeParse(input);
  if (!parsed.success)
    return { ok: false, message: de.admin.menu.errors.invalid };
  const item = await itemAccess(parsed.data.itemId);
  if (!item) return { ok: false, message: de.admin.menu.errors.forbidden };
  const admin = createAdminClient();
  if (parsed.data.groupId) {
    const group = await groupAccess(parsed.data.groupId);
    if (!group || group.group.menu_item_id !== item.item.id)
      return { ok: false, message: de.admin.menu.errors.forbidden };
  }
  if (parsed.data.requiredIfOptionId) {
    const { data: trigger } = await admin
      .from("options")
      .select("id,option_groups!inner(menu_item_id)")
      .eq("id", parsed.data.requiredIfOptionId)
      .maybeSingle();
    if (!trigger || trigger.option_groups.menu_item_id !== item.item.id)
      return { ok: false, message: de.admin.menu.errors.invalidCondition };
  }
  const row = {
    menu_item_id: item.item.id,
    name: parsed.data.name,
    min_select: parsed.data.minSelect,
    max_select: parsed.data.maxSelect,
    required_if_option_id: parsed.data.requiredIfOptionId,
  };
  let error;
  if (parsed.data.groupId) {
    ({ error } = await admin
      .from("option_groups")
      .update(row)
      .eq("id", parsed.data.groupId));
  } else {
    const { data: last } = await admin
      .from("option_groups")
      .select("sort_order")
      .eq("menu_item_id", item.item.id)
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    ({ error } = await admin
      .from("option_groups")
      .insert({ ...row, sort_order: (last?.sort_order ?? 0) + 10 }));
  }
  if (error)
    return {
      ok: false,
      message:
        error.code === "23505"
          ? de.admin.menu.errors.duplicateGroup
          : de.admin.menu.errors.failed,
    };
  await refreshLocations([item.item.location_id]);
  return { ok: true };
}

export async function deleteOptionGroupAction(
  groupId: string,
): Promise<MenuActionResult> {
  const id = idSchema.safeParse(groupId);
  if (!id.success) return { ok: false, message: de.admin.menu.errors.invalid };
  const group = await groupAccess(id.data);
  if (!group) return { ok: false, message: de.admin.menu.errors.forbidden };
  const { error } = await createAdminClient()
    .from("option_groups")
    .delete()
    .eq("id", id.data);
  if (error) return { ok: false, message: de.admin.menu.errors.failed };
  await refreshLocations([group.group.menu_items.location_id]);
  return { ok: true };
}

export async function saveOptionAction(
  input: unknown,
): Promise<MenuActionResult> {
  const raw = z
    .object({
      groupId: idSchema,
      optionId: idSchema.nullable(),
      name: z.string().trim().min(1).max(120),
      price: z.string().max(30),
      deposit: z.string().max(30),
      isAvailable: z.boolean(),
      isDefault: z.boolean(),
    })
    .safeParse(input);
  if (!raw.success) return { ok: false, message: de.admin.menu.errors.invalid };
  const group = await groupAccess(raw.data.groupId);
  if (!group) return { ok: false, message: de.admin.menu.errors.forbidden };
  const price = parseEuroCents(raw.data.price);
  const deposit = parseEuroCents(raw.data.deposit);
  if (price === null || deposit === null)
    return { ok: false, message: de.admin.menu.errors.invalidPrice };
  const admin = createAdminClient();
  const row = {
    group_id: group.group.id,
    name: raw.data.name,
    price_delta_cents: price,
    deposit_cents: deposit,
    is_available: raw.data.isAvailable,
    is_default: raw.data.isDefault,
  };
  let error;
  if (raw.data.optionId) {
    const { data: existing } = await admin
      .from("options")
      .select("id")
      .eq("id", raw.data.optionId)
      .eq("group_id", group.group.id)
      .maybeSingle();
    if (!existing)
      return { ok: false, message: de.admin.menu.errors.forbidden };
    ({ error } = await admin.from("options").update(row).eq("id", existing.id));
  } else {
    const { data: last } = await admin
      .from("options")
      .select("sort_order")
      .eq("group_id", group.group.id)
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    ({ error } = await admin
      .from("options")
      .insert({ ...row, sort_order: (last?.sort_order ?? 0) + 10 }));
  }
  if (error)
    return {
      ok: false,
      message:
        error.code === "23505"
          ? de.admin.menu.errors.duplicateOption
          : de.admin.menu.errors.failed,
    };
  await refreshLocations([group.group.menu_items.location_id]);
  return { ok: true };
}

export async function deleteOptionAction(
  optionId: string,
): Promise<MenuActionResult> {
  const id = idSchema.safeParse(optionId);
  if (!id.success) return { ok: false, message: de.admin.menu.errors.invalid };
  const admin = createAdminClient();
  const { data } = await admin
    .from("options")
    .select("id,option_groups!inner(id,menu_items!inner(location_id))")
    .eq("id", id.data)
    .maybeSingle();
  if (
    !data ||
    !(await requireLocationAccess(data.option_groups.menu_items.location_id))
  )
    return { ok: false, message: de.admin.menu.errors.forbidden };
  const { error } = await admin.from("options").delete().eq("id", data.id);
  if (error) return { ok: false, message: de.admin.menu.errors.failed };
  await refreshLocations([data.option_groups.menu_items.location_id]);
  return { ok: true };
}

export async function copyOptionGroupAction(
  input: unknown,
): Promise<MenuActionResult> {
  const parsed = z
    .object({
      sourceGroupId: idSchema,
      targetItemIds: z.array(idSchema).min(1).max(100),
    })
    .safeParse(input);
  if (
    !parsed.success ||
    new Set(parsed.data?.targetItemIds).size !==
      parsed.data?.targetItemIds.length
  )
    return { ok: false, message: de.admin.menu.errors.invalid };
  const sourceAccess = await groupAccess(parsed.data.sourceGroupId);
  if (!sourceAccess)
    return { ok: false, message: de.admin.menu.errors.forbidden };
  const admin = createAdminClient();
  const { data: source } = await admin
    .from("option_groups")
    .select("*,options:options!options_group_id_fkey(*)")
    .eq("id", parsed.data.sourceGroupId)
    .single();
  const { data: targets } = await admin
    .from("menu_items")
    .select(
      "id,location_id,option_groups(id,name,options:options!options_group_id_fkey(id,name))",
    )
    .in("id", parsed.data.targetItemIds);
  if (!source || (targets?.length ?? 0) !== parsed.data.targetItemIds.length)
    return { ok: false, message: de.admin.menu.errors.invalid };
  const sourceTrigger = source.required_if_option_id
    ? (source.options.find(({ id }) => id === source.required_if_option_id) ??
      (
        await admin
          .from("options")
          .select("name")
          .eq("id", source.required_if_option_id)
          .maybeSingle()
      ).data)
    : null;
  const plans: Array<{
    targetId: string;
    locationId: string;
    triggerId: string | null;
  }> = [];
  for (const target of targets ?? []) {
    const targetAccess = await requireLocationAccess(target.location_id);
    if (!targetAccess)
      return { ok: false, message: de.admin.menu.errors.forbidden };
    if (
      target.location_id !== sourceAccess.group.menu_items.location_id &&
      targetAccess.currentUser.role !== "owner"
    )
      return { ok: false, message: de.admin.menu.errors.forbidden };
    if (
      target.option_groups.some(
        (group) => group.name.toLowerCase() === source.name.toLowerCase(),
      )
    )
      return { ok: false, message: de.admin.menu.errors.duplicateGroup };
    const trigger = sourceTrigger
      ? target.option_groups
          .flatMap((group) => group.options)
          .find(
            (option) =>
              option.name.toLowerCase() === sourceTrigger.name.toLowerCase(),
          )
      : null;
    if (sourceTrigger && !trigger)
      return { ok: false, message: de.admin.menu.errors.copyConditionMissing };
    plans.push({
      targetId: target.id,
      locationId: target.location_id,
      triggerId: trigger?.id ?? null,
    });
  }

  const createdGroupIds: string[] = [];
  const affected = new Set<string>();
  for (const plan of plans) {
    const newGroupId = crypto.randomUUID();
    const { error: groupError } = await admin.from("option_groups").insert({
      id: newGroupId,
      menu_item_id: plan.targetId,
      name: source.name,
      min_select: source.min_select,
      max_select: source.max_select,
      sort_order: source.sort_order,
      required_if_option_id: plan.triggerId,
    });
    if (groupError) {
      if (createdGroupIds.length)
        await admin.from("option_groups").delete().in("id", createdGroupIds);
      return { ok: false, message: de.admin.menu.errors.failed };
    }
    createdGroupIds.push(newGroupId);
    if (source.options.length) {
      const { error: optionsError } = await admin.from("options").insert(
        source.options.map((option) => ({
          group_id: newGroupId,
          name: option.name,
          price_delta_cents: option.price_delta_cents,
          deposit_cents: option.deposit_cents,
          is_available: option.is_available,
          is_default: option.is_default,
          sort_order: option.sort_order,
        })),
      );
      if (optionsError) {
        await admin.from("option_groups").delete().in("id", createdGroupIds);
        return { ok: false, message: de.admin.menu.errors.failed };
      }
    }
    affected.add(plan.locationId);
  }
  await refreshLocations(affected);
  return { ok: true };
}
