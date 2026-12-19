"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import {
  type AdminActionState,
  parseBranchFormData,
  type BranchFormValue,
} from "@/lib/admin/branch-schema";
import { canManageOwnersOnly } from "@/lib/admin/permissions";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { createAdminClient } from "@/lib/supabase/admin";
import { de } from "@/messages/de";

async function ownerAllowed() {
  const user = await getCurrentUser();
  return Boolean(user && canManageOwnersOnly(user.role));
}

function locationRow(value: BranchFormValue) {
  return {
    name: value.name,
    slug: value.slug,
    address_line1: value.addressLine1,
    address_line2: value.addressLine2,
    postal_code: value.postalCode,
    city: value.city,
    country_code: "DE",
    phone: value.phone,
    email: value.email,
    halal: value.halal,
    is_active: value.isActive,
    pickup_enabled: value.pickupEnabled,
    delivery_enabled: value.deliveryEnabled,
    delivery_fee_cents: value.deliveryFeeCents,
    min_order_cents: value.minOrderCents,
    estimated_prep_minutes: value.estimatedPrepMinutes,
    accepts_orders: !value.paused,
  };
}

async function replaceBranchSchedules(
  locationId: string,
  value: BranchFormValue,
) {
  const admin = createAdminClient();
  const { error: hoursDeleteError } = await admin
    .from("location_opening_hours")
    .delete()
    .eq("location_id", locationId);
  if (hoursDeleteError) return false;
  if (value.openingHours.length > 0) {
    const { error } = await admin.from("location_opening_hours").insert(
      value.openingHours.map((range) => ({
        location_id: locationId,
        weekday: range.weekday,
        open_time: range.openTime,
        close_time: range.closeTime,
      })),
    );
    if (error) return false;
  }

  const { error: zonesDeleteError } = await admin
    .from("delivery_zones")
    .delete()
    .eq("location_id", locationId);
  if (zonesDeleteError) return false;
  if (value.postalCodes.length > 0) {
    const { error } = await admin.from("delivery_zones").insert(
      value.postalCodes.map((postalCode) => ({
        location_id: locationId,
        postal_code: postalCode,
        fee_cents: 0,
        min_order_cents: null,
      })),
    );
    if (error) return false;
  }
  return true;
}

async function copyMenu(sourceLocationId: string, targetLocationId: string) {
  const admin = createAdminClient();
  const [
    { data: categories, error: categoryError },
    { data: items, error: itemError },
  ] = await Promise.all([
    admin
      .from("categories")
      .select("*")
      .eq("location_id", sourceLocationId)
      .order("sort_order"),
    admin
      .from("menu_items")
      .select("*,option_groups(*,options:options!options_group_id_fkey(*))")
      .eq("location_id", sourceLocationId)
      .order("sort_order"),
  ]);
  if (categoryError || itemError) return false;

  // IDs are allocated before insertion so the full graph can be copied in a
  // few bulk queries while retaining explicit old-to-new mappings.
  const categoryIds = new Map(
    (categories ?? []).map((category) => [category.id, crypto.randomUUID()]),
  );
  const itemIds = new Map(
    (items ?? []).map((item) => [item.id, crypto.randomUUID()]),
  );
  const groupIds = new Map<string, string>();
  const optionIds = new Map<string, string>();
  const sourceConditionByTargetGroup = new Map<string, string | null>();
  for (const item of items ?? []) {
    for (const group of item.option_groups) {
      const targetGroupId = crypto.randomUUID();
      groupIds.set(group.id, targetGroupId);
      sourceConditionByTargetGroup.set(
        targetGroupId,
        group.required_if_option_id,
      );
      for (const option of group.options) {
        optionIds.set(option.id, crypto.randomUUID());
      }
    }
  }

  const categoryRows = (categories ?? []).map((category) => ({
    id: categoryIds.get(category.id)!,
    location_id: targetLocationId,
    name: category.name,
    image_url: category.image_url,
    sort_order: category.sort_order,
    is_active: category.is_active,
  }));
  const itemRows = (items ?? []).map((item) => ({
    id: itemIds.get(item.id)!,
    location_id: targetLocationId,
    category_id: categoryIds.get(item.category_id)!,
    name: item.name,
    description: item.description,
    price_cents: item.price_cents,
    deposit_cents: item.deposit_cents,
    item_number: item.item_number,
    image_url: item.image_url,
    allergens: item.allergens,
    additives: item.additives,
    is_available: item.is_available,
    sort_order: item.sort_order,
  }));
  const groupRows = (items ?? []).flatMap((item) =>
    item.option_groups.map((group) => ({
      id: groupIds.get(group.id)!,
      menu_item_id: itemIds.get(item.id)!,
      name: group.name,
      min_select: group.min_select,
      max_select: group.max_select,
      sort_order: group.sort_order,
      required_if_option_id: null as string | null,
    })),
  );
  const optionRows = (items ?? []).flatMap((item) =>
    item.option_groups.flatMap((group) =>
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
    ),
  );

  if (categoryRows.length) {
    const { error } = await admin.from("categories").insert(categoryRows);
    if (error) return false;
  }
  if (itemRows.length) {
    const { error } = await admin.from("menu_items").insert(itemRows);
    if (error) return false;
  }
  if (groupRows.length) {
    const { error } = await admin.from("option_groups").insert(groupRows);
    if (error) return false;
  }
  if (optionRows.length) {
    const { error } = await admin.from("options").insert(optionRows);
    if (error) return false;
  }

  const remappedGroups = groupRows.map((row) => {
    const sourceCondition = sourceConditionByTargetGroup.get(row.id);
    return {
      ...row,
      required_if_option_id: sourceCondition
        ? (optionIds.get(sourceCondition) ?? null)
        : null,
    };
  });
  if (
    remappedGroups.some(
      (row) =>
        sourceConditionByTargetGroup.get(row.id) && !row.required_if_option_id,
    )
  )
    return false;
  if (remappedGroups.length) {
    const { error } = await admin
      .from("option_groups")
      .upsert(remappedGroups, { onConflict: "id" });
    if (error) return false;
  }
  return true;
}

function invalidState(
  result: ReturnType<typeof parseBranchFormData>,
): AdminActionState {
  return {
    status: "error",
    message: de.admin.locations.errors.invalid,
    fieldErrors: result.success
      ? undefined
      : result.error.flatten().fieldErrors,
  };
}

export async function createBranchAction(
  _state: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  if (!(await ownerAllowed()))
    return { status: "error", message: de.admin.locations.errors.forbidden };
  const parsed = parseBranchFormData(formData);
  if (!parsed.success) return invalidState(parsed);
  const value = parsed.data;
  const admin = createAdminClient();
  if (value.copyFromLocationId) {
    const { data: source } = await admin
      .from("locations")
      .select("id")
      .eq("id", value.copyFromLocationId)
      .maybeSingle();
    if (!source) return invalidState(parsed);
  }
  const { data: location, error } = await admin
    .from("locations")
    .insert(locationRow(value))
    .select("id")
    .single();
  if (error || !location) {
    return {
      status: "error",
      message:
        error?.code === "23505"
          ? de.admin.locations.errors.duplicateSlug
          : de.admin.locations.errors.saveFailed,
    };
  }
  const scheduleSaved = await replaceBranchSchedules(location.id, value);
  const menuCopied = value.copyFromLocationId
    ? await copyMenu(value.copyFromLocationId, location.id)
    : true;
  if (!scheduleSaved || !menuCopied) {
    await admin.from("locations").delete().eq("id", location.id);
    return { status: "error", message: de.admin.locations.errors.saveFailed };
  }
  revalidatePath("/admin");
  revalidatePath("/");
  redirect("/admin/filialen?status=created");
}

export async function updateBranchAction(
  branchId: string,
  _state: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  if (!(await ownerAllowed()))
    return { status: "error", message: de.admin.locations.errors.forbidden };
  const id = z.string().uuid().safeParse(branchId);
  const parsed = parseBranchFormData(formData);
  if (!id.success || !parsed.success) return invalidState(parsed);
  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("locations")
    .select("id")
    .eq("id", id.data)
    .maybeSingle();
  if (!existing)
    return { status: "error", message: de.admin.locations.errors.notFound };
  const { error } = await admin
    .from("locations")
    .update(locationRow(parsed.data))
    .eq("id", id.data);
  if (error)
    return {
      status: "error",
      message:
        error.code === "23505"
          ? de.admin.locations.errors.duplicateSlug
          : de.admin.locations.errors.saveFailed,
    };
  if (!(await replaceBranchSchedules(id.data, parsed.data))) {
    return { status: "error", message: de.admin.locations.errors.saveFailed };
  }
  revalidatePath("/admin");
  revalidatePath("/");
  redirect("/admin/filialen?status=saved");
}

export async function deleteBranchAction(branchId: string) {
  if (!(await ownerAllowed())) return;
  const id = z.string().uuid().safeParse(branchId);
  if (!id.success) return;
  const admin = createAdminClient();
  const { count, error: countError } = await admin
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("location_id", id.data);
  if (countError) redirect("/admin/filialen?status=delete-error");
  if ((count ?? 0) === 0) {
    const { error } = await admin.from("locations").delete().eq("id", id.data);
    if (error) redirect("/admin/filialen?status=delete-error");
    revalidatePath("/admin");
    revalidatePath("/");
    redirect("/admin/filialen?status=deleted");
  }
  const { error } = await admin
    .from("locations")
    .update({
      archived_at: new Date().toISOString(),
      is_active: false,
      accepts_orders: false,
    })
    .eq("id", id.data);
  if (error) redirect("/admin/filialen?status=delete-error");
  revalidatePath("/admin");
  revalidatePath("/");
  redirect("/admin/filialen?status=archived");
}
