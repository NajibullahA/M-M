import "server-only";

import { Resend } from "resend";
import { z } from "zod";

import {
  orderEmailIdempotencyKey,
  renderOrderEmail,
  type OrderEmailData,
} from "@/lib/email/order-email";
import { parseOrderOptions } from "@/lib/orders/snapshots";
import { createAdminClient } from "@/lib/supabase/admin";
import { siteConfig } from "@/config/site";
import type { Tables } from "@/types/database.types";

const emailEnvSchema = z.object({
  apiKey: z.string().min(1),
  from: z.string().min(3),
});

function emailConfig() {
  return emailEnvSchema.parse({
    apiKey: process.env.RESEND_API_KEY,
    from: process.env.RESEND_FROM_EMAIL,
  });
}

async function loadOrder(orderId: string): Promise<{
  order: OrderEmailData;
  branchEmail: string | null;
} | null> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("orders")
    .select(
      "id,order_number,user_id,guest_token,guest_name,guest_email,guest_phone,type,delivery_address_line1,delivery_address_line2,delivery_postal_code,delivery_city,requested_time,notes,cancellation_reason,subtotal_cents,deposit_cents,delivery_fee_cents,total_cents,locations!orders_location_id_fkey(name,address_line1,address_line2,postal_code,city,phone,email),order_items(item_number_snapshot,name_snapshot,quantity,note,line_total_cents,line_deposit_cents,options_snapshot)",
    )
    .eq("id", orderId)
    .maybeSingle();
  if (error || !data || !data.locations) return null;
  const location = data.locations;
  return {
    branchEmail: location.email,
    order: {
      id: data.id,
      orderNumber: data.order_number,
      userId: data.user_id,
      guestToken: data.guest_token,
      customerName: data.guest_name,
      customerEmail: data.guest_email,
      customerPhone: data.guest_phone,
      type: data.type,
      deliveryAddress:
        [
          data.delivery_address_line1,
          data.delivery_address_line2,
          [data.delivery_postal_code, data.delivery_city]
            .filter(Boolean)
            .join(" "),
        ]
          .filter(Boolean)
          .join(", ") || null,
      requestedTime: data.requested_time,
      notes: data.notes,
      cancellationReason: data.cancellation_reason,
      subtotalCents: data.subtotal_cents,
      depositCents: data.deposit_cents,
      deliveryFeeCents: data.delivery_fee_cents,
      totalCents: data.total_cents,
      location: {
        name: location.name,
        address: [
          location.address_line1,
          location.address_line2,
          `${location.postal_code} ${location.city}`,
        ]
          .filter(Boolean)
          .join(", "),
        phone: location.phone,
      },
      items: data.order_items.map((item) => ({
        itemNumber: item.item_number_snapshot,
        name: item.name_snapshot,
        quantity: item.quantity,
        note: item.note,
        lineTotalCents: item.line_total_cents,
        lineDepositCents: item.line_deposit_cents,
        options: parseOrderOptions(item.options_snapshot),
      })),
    },
  };
}

type OutboxRow = Tables<"order_email_outbox">;

function errorMessage(error: unknown) {
  if (error instanceof Error) return error.message.slice(0, 1000);
  return "Unbekannter E-Mail-Fehler";
}

async function markFailed(row: OutboxRow, error: unknown) {
  const admin = createAdminClient();
  const delaySeconds = Math.min(3600, 30 * 2 ** Math.min(row.attempts, 7));
  await admin
    .from("order_email_outbox")
    .update({
      status: "failed",
      locked_at: null,
      last_error: errorMessage(error),
      available_at: new Date(Date.now() + delaySeconds * 1000).toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", row.id)
    .eq("status", "processing");
}

async function sendClaimedEmail(row: OutboxRow) {
  try {
    const config = emailConfig();
    const loaded = await loadOrder(row.order_id);
    if (!loaded) throw new Error("Bestellung für E-Mail nicht gefunden.");
    const rendered = renderOrderEmail({
      event: row.event,
      recipientKind: row.recipient_kind,
      order: loaded.order,
      siteUrl: siteConfig.url,
    });
    const resend = new Resend(config.apiKey);
    const { data, error } = await resend.emails.send(
      {
        from: config.from,
        to: [row.recipient_email],
        replyTo:
          row.recipient_kind === "branch"
            ? (loaded.order.customerEmail ?? undefined)
            : (loaded.branchEmail ?? undefined),
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
      },
      {
        idempotencyKey: orderEmailIdempotencyKey(
          row.order_id,
          row.event,
          row.recipient_kind,
        ),
      },
    );
    if (error || !data?.id)
      throw new Error(
        error?.message ?? "Resend hat keine E-Mail-ID geliefert.",
      );
    const admin = createAdminClient();
    const { error: saveError } = await admin
      .from("order_email_outbox")
      .update({
        status: "sent",
        resend_email_id: data.id,
        sent_at: new Date().toISOString(),
        locked_at: null,
        last_error: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", row.id)
      .eq("status", "processing");
    if (saveError) throw saveError;
    return true;
  } catch (error) {
    await markFailed(row, error);
    return false;
  }
}

export async function processOrderEmailOutbox({
  orderId,
  limit = 20,
}: {
  orderId?: string;
  limit?: number;
} = {}) {
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("claim_order_email_outbox", {
    p_limit: Math.max(1, Math.min(limit, 100)),
    p_order_id: orderId,
  });
  if (error || !data) return { claimed: 0, sent: 0, failed: 0 };
  let sent = 0;
  for (const row of data) {
    if (await sendClaimedEmail(row)) sent += 1;
  }
  return { claimed: data.length, sent, failed: data.length - sent };
}
