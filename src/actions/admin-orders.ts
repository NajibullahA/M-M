"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireAdmin } from "@/lib/admin/context";
import { canAccessBranch } from "@/lib/admin/permissions";
import { canTransitionOrder } from "@/lib/admin/order-workflow";
import { scheduleOrderEmails } from "@/lib/email/schedule-order-emails";
import { createAdminClient } from "@/lib/supabase/admin";

const transitionSchema = z
  .object({
    orderId: z.string().uuid(),
    status: z.enum([
      "pending_payment",
      "new",
      "accepted",
      "preparing",
      "ready",
      "out_for_delivery",
      "completed",
      "cancelled",
    ]),
    reason: z.string().trim().max(500).optional().default(""),
  })
  .superRefine((value, context) => {
    if (value.status === "cancelled" && value.reason.length < 3) {
      context.addIssue({
        code: "custom",
        path: ["reason"],
        message: "required",
      });
    }
  });

export type OrderActionResult = {
  ok: boolean;
  error?: "invalid" | "forbidden" | "transition" | "expired" | "failed";
};

const undoSchema = z.object({ orderId: z.string().uuid() });

export async function transitionOrderAction(
  input: unknown,
): Promise<OrderActionResult> {
  const parsed = transitionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const currentUser = await requireAdmin();
  const admin = createAdminClient();
  const { data: order, error: loadError } = await admin
    .from("orders")
    .select("id,location_id,status,type")
    .eq("id", parsed.data.orderId)
    .maybeSingle();
  if (loadError || !order) return { ok: false, error: "failed" };
  if (
    !canAccessBranch(
      currentUser.role,
      currentUser.accessibleLocationIds,
      order.location_id,
    )
  ) {
    return { ok: false, error: "forbidden" };
  }
  if (!canTransitionOrder(order.status, parsed.data.status, order.type)) {
    return { ok: false, error: "transition" };
  }

  const { data: updated, error } = await admin
    .from("orders")
    .update({
      status: parsed.data.status,
      status_changed_by: currentUser.user.id,
      cancellation_reason:
        parsed.data.status === "cancelled" ? parsed.data.reason : null,
    })
    .eq("id", order.id)
    .eq("status", order.status)
    .select("id")
    .maybeSingle();
  if (error || !updated) return { ok: false, error: "transition" };
  revalidatePath("/admin");
  revalidatePath("/admin/bestellungen/verlauf");
  revalidatePath("/admin/umsatz");
  revalidatePath(`/order/${order.id}`);
  if (
    parsed.data.status === "ready" ||
    parsed.data.status === "out_for_delivery" ||
    parsed.data.status === "cancelled"
  ) {
    scheduleOrderEmails(order.id);
  }
  return { ok: true };
}

export async function undoCompletedOrderAction(
  input: unknown,
): Promise<OrderActionResult> {
  const parsed = undoSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const currentUser = await requireAdmin();
  const admin = createAdminClient();
  const { data: order, error: loadError } = await admin
    .from("orders")
    .select(
      "id,location_id,status,type,order_status_history(status,changed_at)",
    )
    .eq("id", parsed.data.orderId)
    .maybeSingle();
  if (loadError || !order) return { ok: false, error: "failed" };
  if (
    !canAccessBranch(
      currentUser.role,
      currentUser.accessibleLocationIds,
      order.location_id,
    )
  ) {
    return { ok: false, error: "forbidden" };
  }
  if (order.status !== "completed") return { ok: false, error: "transition" };
  const history = [...order.order_status_history].sort((left, right) =>
    right.changed_at.localeCompare(left.changed_at),
  );
  const completed = history.find((entry) => entry.status === "completed");
  const previous = history.find(
    (entry) => completed && entry.changed_at < completed.changed_at,
  );
  if (
    !completed ||
    !previous ||
    Date.now() - new Date(completed.changed_at).getTime() > 5 * 60_000
  ) {
    return { ok: false, error: "expired" };
  }
  const expected = order.type === "delivery" ? "out_for_delivery" : "ready";
  if (previous.status !== expected) return { ok: false, error: "transition" };
  const { data: updated, error } = await admin
    .from("orders")
    .update({
      status: expected,
      status_changed_by: currentUser.user.id,
      cancellation_reason: null,
    })
    .eq("id", order.id)
    .eq("status", "completed")
    .select("id")
    .maybeSingle();
  if (error || !updated) return { ok: false, error: "transition" };
  revalidatePath("/admin");
  revalidatePath("/admin/bestellungen/verlauf");
  revalidatePath("/admin/umsatz");
  revalidatePath(`/order/${order.id}`);
  return { ok: true };
}
