import "server-only";

import { getOpeningStatus } from "@/lib/opening-hours";
import {
  calculateOrderPrice,
  type PricingInput,
  type PricingItem,
} from "@/lib/pricing/calculate-order";
import { createAdminClient } from "@/lib/supabase/admin";

export async function priceCartFromDatabase({
  locationId,
  input,
}: {
  locationId: string;
  input: PricingInput;
}) {
  const supabase = createAdminClient();
  const itemIds = Array.from(new Set(input.lines.map((line) => line.itemId)));
  const [locationResult, itemResult, zoneResult] = await Promise.all([
    supabase
      .from("locations")
      .select(
        `id,is_active,archived_at,accepts_orders,pickup_enabled,delivery_enabled,min_order_cents,delivery_fee_cents,location_opening_hours (id,weekday,open_time,close_time)`,
      )
      .eq("id", locationId)
      .maybeSingle(),
    supabase
      .from("menu_items")
      .select(
        `id,item_number,name,price_cents,deposit_cents,is_available,option_groups (id,name,min_select,max_select,required_if_option_id,options:options!options_group_id_fkey (id,name,price_delta_cents,deposit_cents,is_available))`,
      )
      .eq("location_id", locationId)
      .in("id", itemIds),
    supabase
      .from("delivery_zones")
      .select("postal_code,min_order_cents")
      .eq("location_id", locationId),
  ]);
  const location = locationResult.data;
  if (
    locationResult.error ||
    !location ||
    !location.is_active ||
    location.archived_at
  )
    throw new Error("location_not_found");
  if (itemResult.error || zoneResult.error)
    throw new Error("pricing_load_failed");

  const items: PricingItem[] = (itemResult.data ?? []).map((item) => ({
    id: item.id,
    itemNumber: item.item_number,
    name: item.name,
    priceCents: item.price_cents,
    depositCents: item.deposit_cents,
    isAvailable: item.is_available,
    groups: item.option_groups.map((group) => ({
      id: group.id,
      name: group.name,
      minSelect: group.min_select,
      maxSelect: group.max_select,
      requiredIfOptionId: group.required_if_option_id,
      options: group.options.map((option) => ({
        id: option.id,
        name: option.name,
        priceDeltaCents: option.price_delta_cents,
        depositCents: option.deposit_cents,
        isAvailable: option.is_available,
      })),
    })),
  }));

  return calculateOrderPrice(input, {
    location: {
      acceptsOrders: location.accepts_orders,
      isOpen: getOpeningStatus(location.location_opening_hours).isOpen,
      pickupEnabled: location.pickup_enabled,
      deliveryEnabled: location.delivery_enabled,
      minOrderCents: location.min_order_cents,
      deliveryFeeCents: location.delivery_fee_cents,
    },
    zones: (zoneResult.data ?? []).map((zone) => ({
      postalCode: zone.postal_code,
      minOrderCents: zone.min_order_cents,
    })),
    items,
  });
}
