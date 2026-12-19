import "server-only";

import { cache } from "react";

import { createClient } from "@/lib/supabase/server";
import type {
  LocationMenu,
  PublicLocation,
  PublicMenuCategory,
} from "@/types/menu";

export const getActiveLocations = cache(async (): Promise<PublicLocation[]> => {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("locations")
      .select(
        `
          id,
          slug,
          name,
          address_line1,
          address_line2,
          postal_code,
          city,
          phone,
          halal,
          accepts_orders,
          pickup_enabled,
          delivery_enabled,
          delivery_fee_cents,
          min_order_cents,
          location_opening_hours (id, weekday, open_time, close_time)
        `,
      )
      .eq("is_active", true)
      .is("archived_at", null)
      .order("name");

    if (error) return [];

    return data.map((location) => ({
      id: location.id,
      slug: location.slug,
      name: location.name,
      addressLine1: location.address_line1,
      addressLine2: location.address_line2,
      postalCode: location.postal_code,
      city: location.city,
      phone: location.phone,
      halal: location.halal,
      acceptsOrders: location.accepts_orders,
      pickupEnabled: location.pickup_enabled,
      deliveryEnabled: location.delivery_enabled,
      deliveryFeeCents: location.delivery_fee_cents,
      minOrderCents: location.min_order_cents,
      openingHours: [...location.location_opening_hours].sort(
        (left, right) =>
          left.weekday - right.weekday ||
          left.open_time.localeCompare(right.open_time),
      ),
    }));
  } catch {
    return [];
  }
});

export const getLocationMenu = cache(
  async (slug: string): Promise<LocationMenu | null> => {
    const location = (await getActiveLocations()).find(
      (entry) => entry.slug === slug,
    );
    if (!location) return null;

    try {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("categories")
        .select(
          `
            id,
            name,
            image_url,
            sort_order,
            menu_items (
              id,
              item_number,
              name,
              description,
              price_cents,
              deposit_cents,
              image_url,
              allergens,
              additives,
              is_available,
              sort_order,
              option_groups (
                id,
                name,
                min_select,
                max_select,
                required_if_option_id,
                sort_order,
                options:options!options_group_id_fkey (
                  id,
                  name,
                  price_delta_cents,
                  deposit_cents,
                  is_available,
                  is_default,
                  sort_order
                )
              )
            )
          `,
        )
        .eq("location_id", location.id)
        .eq("is_active", true)
        .order("sort_order")
        .order("sort_order", { referencedTable: "menu_items" });

      if (error) return { location, categories: [] };

      const categories: PublicMenuCategory[] = data.map((category) => ({
        id: category.id,
        name: category.name,
        imageUrl: category.image_url,
        items: category.menu_items.map((item) => ({
          id: item.id,
          itemNumber: item.item_number,
          name: item.name,
          description: item.description,
          priceCents: item.price_cents,
          depositCents: item.deposit_cents,
          imageUrl: item.image_url,
          allergens: item.allergens,
          additives: item.additives,
          isAvailable: item.is_available,
          optionGroups: item.option_groups
            .map((group) => ({
              id: group.id,
              name: group.name,
              minSelect: group.min_select,
              maxSelect: group.max_select,
              requiredIfOptionId: group.required_if_option_id,
              sortOrder: group.sort_order,
              options: group.options
                .map((option) => ({
                  id: option.id,
                  name: option.name,
                  priceDeltaCents: option.price_delta_cents,
                  depositCents: option.deposit_cents,
                  isAvailable: option.is_available,
                  isDefault: option.is_default,
                  sortOrder: option.sort_order,
                }))
                .sort(
                  (left, right) =>
                    left.sortOrder - right.sortOrder ||
                    left.name.localeCompare(right.name, "de"),
                ),
            }))
            .sort((left, right) => left.sortOrder - right.sortOrder),
        })),
      }));

      return { location, categories };
    } catch {
      return { location, categories: [] };
    }
  },
);

export const getDeliveryZonePostalCodes = cache(
  async (locationId: string): Promise<string[]> => {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("delivery_zones")
        .select("postal_code")
        .eq("location_id", locationId)
        .order("postal_code");

      if (error) return [];
      return data.map((zone) => zone.postal_code);
    } catch {
      return [];
    }
  },
);
