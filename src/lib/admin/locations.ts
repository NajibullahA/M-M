import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import type { BranchEditorValue } from "@/lib/admin/branch-schema";

export async function getOwnerLocations() {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("locations")
    .select(
      "id,name,slug,address_line1,address_line2,postal_code,city,phone,email,halal,is_active,pickup_enabled,delivery_enabled,delivery_fee_cents,min_order_cents,estimated_prep_minutes,accepts_orders,archived_at,created_at",
    )
    .order("archived_at", { nullsFirst: true })
    .order("name");
  if (error) throw new Error("Filialen konnten nicht geladen werden.");
  return data;
}

export async function getBranchEditorValue(
  id: string,
): Promise<BranchEditorValue | null> {
  const admin = createAdminClient();
  const [{ data: location, error }, { data: hours }, { data: zones }] =
    await Promise.all([
      admin.from("locations").select("*").eq("id", id).maybeSingle(),
      admin
        .from("location_opening_hours")
        .select("weekday,open_time,close_time")
        .eq("location_id", id)
        .order("weekday")
        .order("open_time"),
      admin
        .from("delivery_zones")
        .select("postal_code")
        .eq("location_id", id)
        .order("postal_code"),
    ]);
  if (error || !location) return null;
  return {
    id: location.id,
    name: location.name,
    slug: location.slug,
    addressLine1: location.address_line1,
    addressLine2: location.address_line2,
    postalCode: location.postal_code,
    city: location.city,
    phone: location.phone,
    email: location.email,
    halal: location.halal,
    isActive: location.is_active,
    pickupEnabled: location.pickup_enabled,
    deliveryEnabled: location.delivery_enabled,
    deliveryFeeCents: location.delivery_fee_cents,
    minOrderCents: location.min_order_cents,
    estimatedPrepMinutes: location.estimated_prep_minutes,
    paused: !location.accepts_orders,
    openingHours: (hours ?? []).map((range) => ({
      weekday: range.weekday,
      openTime: range.open_time.slice(0, 5),
      closeTime: range.close_time.slice(0, 5),
    })),
    postalCodes: (zones ?? []).map(({ postal_code }) => postal_code),
    copyFromLocationId: null,
  };
}
