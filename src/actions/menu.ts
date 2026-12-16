"use server";

import { z } from "zod";

import { getOpeningStatus } from "@/lib/opening-hours";
import { PricingError } from "@/lib/pricing/calculate-order";
import { priceCartFromDatabase } from "@/lib/pricing/price-cart";
import { cartRequestSchema } from "@/lib/pricing/schemas";
import { createAdminClient } from "@/lib/supabase/admin";

const itemPriceSchema = z.object({
  locationId: z.string().uuid(),
  itemId: z.string().uuid(),
  quantity: z.number().int().min(1).max(20),
  selections: z.record(z.string().uuid(), z.array(z.string().uuid())),
  strict: z.boolean().default(true),
});

export async function calculateMenuItemPrice(
  input: z.input<typeof itemPriceSchema>,
) {
  const parsed = itemPriceSchema.safeParse(input);
  if (!parsed.success)
    return { ok: false as const, reason: "invalid" as const };
  try {
    const price = await priceCartFromDatabase({
      locationId: parsed.data.locationId,
      input: {
        type: "pickup",
        // Adding to a cart validates the complete configuration but does not
        // bypass createOrder's final opening-hours and pause checks.
        mode: parsed.data.strict ? "preview" : "configuration",
        lines: [
          {
            itemId: parsed.data.itemId,
            optionIds: Object.values(parsed.data.selections).flat(),
            quantity: parsed.data.quantity,
            note: "",
          },
        ],
      },
    });
    return { ok: true as const, ...price };
  } catch (error) {
    return {
      ok: false as const,
      reason:
        error instanceof PricingError &&
        ["item_unavailable", "option_unavailable"].includes(error.code)
          ? ("unavailable" as const)
          : ("invalid" as const),
    };
  }
}

export async function previewCart(input: unknown) {
  const parsed = cartRequestSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, code: "invalid" as const };
  try {
    const price = await priceCartFromDatabase({
      locationId: parsed.data.locationId,
      input: {
        type: parsed.data.type,
        mode: "preview",
        postalCode: parsed.data.postalCode,
        lines: parsed.data.lines,
      },
    });
    const admin = createAdminClient();
    const { data: location } = await admin
      .from("locations")
      .select(
        "accepts_orders,min_order_cents,location_opening_hours(id,weekday,open_time,close_time)",
      )
      .eq("id", parsed.data.locationId)
      .maybeSingle();
    const checkoutError = !location
      ? ("invalid" as const)
      : !location.accepts_orders
        ? ("orders_paused" as const)
        : !getOpeningStatus(location.location_opening_hours).isOpen
          ? ("branch_closed" as const)
          : price.subtotalCents < location.min_order_cents
            ? ("minimum_order" as const)
            : null;
    return { ok: true as const, ...price, checkoutError };
  } catch (error) {
    return {
      ok: false as const,
      code: error instanceof PricingError ? error.code : "invalid",
      minimumCents:
        error instanceof PricingError ? error.minimumCents : undefined,
    };
  }
}
