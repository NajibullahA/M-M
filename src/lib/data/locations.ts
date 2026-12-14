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
          accepts_orders,
          pickup_enabled,
          delivery_enabled,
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
      acceptsOrders: location.accepts_orders,
      pickupEnabled: location.pickup_enabled,
      deliveryEnabled: location.delivery_enabled,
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
            sort_order,
            menu_items (
              id,
              name,
              description,
              price_cents,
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
                options (id, name, price_delta_cents, is_available)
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
        items: category.menu_items.map((item) => ({
          id: item.id,
          name: item.name,
          description: item.description,
          priceCents: item.price_cents,
          imageUrl: item.image_url,
          allergens: item.allergens,
          additives: item.additives,
          isAvailable: item.is_available,
          optionGroups: item.option_groups.map((group) => ({
            id: group.id,
            name: group.name,
            minSelect: group.min_select,
            maxSelect: group.max_select,
            options: group.options
              .map((option) => ({
                id: option.id,
                name: option.name,
                priceDeltaCents: option.price_delta_cents,
                isAvailable: option.is_available,
              }))
              .sort((left, right) => left.name.localeCompare(right.name, "de")),
          })),
        })),
      }));

      return { location, categories };
    } catch {
      return { location, categories: [] };
    }
  },
);
