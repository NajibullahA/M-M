"use server";

import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/get-current-user";
import { getOpeningStatus } from "@/lib/opening-hours";
import { scheduleOrderEmails } from "@/lib/email/schedule-order-emails";
import { PricingError } from "@/lib/pricing/calculate-order";
import { priceCartFromDatabase } from "@/lib/pricing/price-cart";
import { cartRequestSchema } from "@/lib/pricing/schemas";
import { createAdminClient } from "@/lib/supabase/admin";

// TEMP: pay on pickup. Stripe will replace this flag in the final payment step.
const TEMP_PAY_ON_PICKUP = true;

const createOrderSchema = cartRequestSchema
  .extend({
    guestName: z.string().trim().min(2).max(120),
    guestEmail: z.string().trim().email().max(254),
    guestPhone: z.string().trim().min(6).max(40),
    deliveryAddressLine1: z.string().trim().max(160).optional(),
    deliveryAddressLine2: z.string().trim().max(160).optional(),
    deliveryCity: z.string().trim().max(120).optional(),
    requestedTime: z.string().datetime().nullable(),
    notes: z.string().trim().max(1000),
    legalAccepted: z.literal(true),
    idempotencyKey: z.string().uuid(),
  })
  .superRefine((value, context) => {
    if (value.type === "pickup") return;
    if (value.requestedTime)
      context.addIssue({
        code: "custom",
        path: ["requestedTime"],
        message: "pickup_only",
      });
    for (const [field, content] of [
      ["deliveryAddressLine1", value.deliveryAddressLine1],
      ["postalCode", value.postalCode],
      ["deliveryCity", value.deliveryCity],
    ] as const) {
      if (!content)
        context.addIssue({
          code: "custom",
          path: [field],
          message: "required",
        });
    }
  });

export async function createOrder(input: unknown) {
  const parsed = createOrderSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, code: "invalid" as const };
  const value = parsed.data;
  const currentUser = await getCurrentUser();
  const admin = createAdminClient();

  const { data: existing } = await admin
    .from("orders")
    .select("id, guest_token")
    .eq("idempotency_key", value.idempotencyKey)
    .maybeSingle();
  if (existing) {
    scheduleOrderEmails(existing.id);
    return { ok: true as const, id: existing.id, token: existing.guest_token };
  }

  try {
    const pricing = await priceCartFromDatabase({
      locationId: value.locationId,
      input: {
        type: value.type,
        postalCode: value.postalCode,
        lines: value.lines,
      },
    });

    if (value.requestedTime) {
      const requested = new Date(value.requestedTime);
      const { data: hours } = await admin
        .from("location_opening_hours")
        .select("id,weekday,open_time,close_time")
        .eq("location_id", value.locationId);
      if (
        requested <= new Date() ||
        !getOpeningStatus(hours ?? [], requested).isOpen
      ) {
        return { ok: false as const, code: "invalid_pickup_time" as const };
      }
    }

    const { data: order, error: orderError } = await admin
      .from("orders")
      .insert({
        location_id: value.locationId,
        user_id: currentUser?.user.id ?? null,
        // Keep a contact snapshot even for registered customers so the kitchen
        // is not affected by later profile changes.
        guest_name: value.guestName,
        guest_email: value.guestEmail,
        guest_phone: value.guestPhone,
        type: value.type,
        delivery_address_line1:
          value.type === "delivery" ? value.deliveryAddressLine1 : null,
        delivery_address_line2:
          value.type === "delivery" ? value.deliveryAddressLine2 || null : null,
        delivery_postal_code:
          value.type === "delivery" ? value.postalCode : null,
        delivery_city: value.type === "delivery" ? value.deliveryCity : null,
        status: TEMP_PAY_ON_PICKUP ? "new" : "pending_payment",
        payment_status: "unpaid",
        subtotal_cents: pricing.subtotalCents,
        deposit_cents: pricing.depositCents,
        delivery_fee_cents: pricing.deliveryFeeCents,
        total_cents: pricing.totalCents,
        notes: value.notes || null,
        requested_time: value.requestedTime,
        idempotency_key: value.idempotencyKey,
      })
      .select("id,guest_token")
      .single();

    if (orderError || !order) {
      if (orderError?.code === "23505") {
        const { data: duplicate } = await admin
          .from("orders")
          .select("id,guest_token")
          .eq("idempotency_key", value.idempotencyKey)
          .single();
        if (duplicate) {
          scheduleOrderEmails(duplicate.id);
          return {
            ok: true as const,
            id: duplicate.id,
            token: duplicate.guest_token,
          };
        }
      }
      return { ok: false as const, code: "save_failed" as const };
    }

    const { error: itemsError } = await admin.from("order_items").insert(
      pricing.lines.map((line) => ({
        order_id: order.id,
        menu_item_id: line.itemId,
        item_number_snapshot: line.itemNumber,
        name_snapshot: line.name,
        note: line.note || null,
        unit_price_cents_snapshot: line.unitPriceCents,
        unit_deposit_cents_snapshot: line.unitDepositCents,
        quantity: line.quantity,
        options_snapshot: line.options,
        line_total_cents: line.lineSubtotalCents,
        line_deposit_cents: line.lineDepositCents,
      })),
    );
    if (itemsError) {
      await admin.from("orders").delete().eq("id", order.id);
      return { ok: false as const, code: "save_failed" as const };
    }
    scheduleOrderEmails(order.id);
    return { ok: true as const, id: order.id, token: order.guest_token };
  } catch (error) {
    return {
      ok: false as const,
      code: error instanceof PricingError ? error.code : "save_failed",
    };
  }
}
