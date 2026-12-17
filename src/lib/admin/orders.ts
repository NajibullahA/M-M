import "server-only";

import { z } from "zod";

import {
  parseOrderOptions,
  type OrderOptionSnapshot,
} from "@/lib/orders/snapshots";
import { berlinDayUtcRange } from "@/lib/date-time";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Enums, Tables } from "@/types/database.types";

export type { OrderOptionSnapshot } from "@/lib/orders/snapshots";

export type AdminOrder = {
  id: string;
  orderNumber: string;
  locationId: string;
  locationName: string;
  status: Enums<"order_status">;
  paymentStatus: Enums<"payment_status">;
  type: Enums<"order_type">;
  customer: { name: string | null; email: string | null; phone: string | null };
  deliveryAddress: string | null;
  requestedTime: string | null;
  notes: string | null;
  createdAt: string;
  subtotalCents: number;
  depositCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  cancellationReason: string | null;
  terminalAt: string | null;
  canUndoCompleted: boolean;
  items: Array<{
    id: string;
    itemNumber: string | null;
    name: string;
    note: string | null;
    quantity: number;
    lineTotalCents: number;
    lineDepositCents: number;
    options: OrderOptionSnapshot[];
  }>;
  history: Array<{
    id: string;
    status: Enums<"order_status">;
    reason: string | null;
    changedAt: string;
  }>;
};

const orderSelect = `id,order_number,location_id,status,payment_status,type,guest_name,guest_email,guest_phone,user_id,delivery_address_line1,delivery_address_line2,delivery_postal_code,delivery_city,requested_time,notes,created_at,subtotal_cents,deposit_cents,delivery_fee_cents,total_cents,cancellation_reason,locations!orders_location_id_fkey(name),order_items(id,item_number_snapshot,name_snapshot,note,quantity,options_snapshot,line_total_cents,line_deposit_cents,created_at),order_status_history(id,status,reason,changed_at)`;

type OrderRow = Pick<
  Tables<"orders">,
  | "id"
  | "order_number"
  | "location_id"
  | "status"
  | "payment_status"
  | "type"
  | "guest_name"
  | "guest_email"
  | "guest_phone"
  | "user_id"
  | "delivery_address_line1"
  | "delivery_address_line2"
  | "delivery_postal_code"
  | "delivery_city"
  | "requested_time"
  | "notes"
  | "created_at"
  | "subtotal_cents"
  | "deposit_cents"
  | "delivery_fee_cents"
  | "total_cents"
  | "cancellation_reason"
> & {
  locations: Pick<Tables<"locations">, "name"> | null;
  order_items: Array<
    Pick<
      Tables<"order_items">,
      | "id"
      | "item_number_snapshot"
      | "name_snapshot"
      | "note"
      | "quantity"
      | "options_snapshot"
      | "line_total_cents"
      | "line_deposit_cents"
      | "created_at"
    >
  >;
  order_status_history: Array<
    Pick<
      Tables<"order_status_history">,
      "id" | "status" | "reason" | "changed_at"
    >
  >;
};

async function customerFallbacks(rows: Array<{ user_id: string | null }>) {
  const admin = createAdminClient();
  const userIds = [
    ...new Set(rows.flatMap((row) => (row.user_id ? [row.user_id] : []))),
  ];
  if (userIds.length === 0)
    return new Map<
      string,
      { name: string | null; email: string | null; phone: string | null }
    >();
  const { data: profiles } = await admin
    .from("profiles")
    .select("id,full_name,phone")
    .in("id", userIds);
  return new Map(
    userIds.map((id) => {
      const profile = profiles?.find((entry) => entry.id === id);
      return [
        id,
        {
          name: profile?.full_name ?? null,
          email: null,
          phone: profile?.phone ?? null,
        },
      ];
    }),
  );
}

async function mapOrders(rows: OrderRow[]): Promise<AdminOrder[]> {
  const fallbacks = await customerFallbacks(rows);
  return rows.map((row) => {
    const fallback = row.user_id ? fallbacks.get(row.user_id) : undefined;
    const address = [
      row.delivery_address_line1,
      row.delivery_address_line2,
      [row.delivery_postal_code, row.delivery_city].filter(Boolean).join(" "),
    ]
      .filter(Boolean)
      .join(", ");
    const terminalEntry = [...row.order_status_history]
      .sort((a, b) => b.changed_at.localeCompare(a.changed_at))
      .find((entry) => entry.status === row.status);
    const terminalAt = ["completed", "cancelled"].includes(row.status)
      ? (terminalEntry?.changed_at ?? null)
      : null;
    return {
      id: row.id,
      orderNumber: row.order_number,
      locationId: row.location_id,
      locationName: row.locations?.name ?? "",
      status: row.status,
      paymentStatus: row.payment_status,
      type: row.type,
      customer: {
        name: row.guest_name ?? fallback?.name ?? null,
        email: row.guest_email ?? fallback?.email ?? null,
        phone: row.guest_phone ?? fallback?.phone ?? null,
      },
      deliveryAddress: address || null,
      requestedTime: row.requested_time,
      notes: row.notes,
      createdAt: row.created_at,
      subtotalCents: row.subtotal_cents,
      depositCents: row.deposit_cents,
      deliveryFeeCents: row.delivery_fee_cents,
      totalCents: row.total_cents,
      cancellationReason: row.cancellation_reason,
      terminalAt,
      canUndoCompleted:
        row.status === "completed" &&
        terminalAt !== null &&
        Date.now() - new Date(terminalAt).getTime() <= 5 * 60_000,
      items: [...row.order_items]
        .sort((a, b) => a.created_at?.localeCompare(b.created_at ?? "") ?? 0)
        .map((item) => ({
          id: item.id,
          itemNumber: item.item_number_snapshot,
          name: item.name_snapshot,
          note: item.note,
          quantity: item.quantity,
          lineTotalCents: item.line_total_cents,
          lineDepositCents: item.line_deposit_cents,
          options: parseOrderOptions(item.options_snapshot),
        })),
      history: [...row.order_status_history]
        .sort((a, b) => a.changed_at.localeCompare(b.changed_at))
        .map((entry) => ({
          id: entry.id,
          status: entry.status,
          reason: entry.reason,
          changedAt: entry.changed_at,
        })),
    };
  });
}

export async function getLiveAdminOrders(locationIds: string[] | null) {
  const admin = createAdminClient();
  const today = berlinDayUtcRange();
  let activeQuery = admin
    .from("orders")
    .select(orderSelect)
    .in("status", [
      "pending_payment",
      "new",
      "accepted",
      "preparing",
      "ready",
      "out_for_delivery",
    ]);
  let terminalEventsQuery = admin
    .from("order_status_history")
    .select("order_id,status,changed_at,orders!inner(location_id,status)")
    .in("status", ["completed", "cancelled"])
    .in("orders.status", ["completed", "cancelled"])
    .gte("changed_at", today.start)
    .lt("changed_at", today.end)
    .order("changed_at", { ascending: false })
    .limit(200);
  if (locationIds) {
    activeQuery = activeQuery.in("location_id", locationIds);
    terminalEventsQuery = terminalEventsQuery.in(
      "orders.location_id",
      locationIds,
    );
  }
  const [activeResult, terminalEventsResult] = await Promise.all([
    activeQuery.order("created_at", { ascending: false }).limit(250),
    terminalEventsQuery,
  ]);
  if (activeResult.error || terminalEventsResult.error)
    throw new Error("Bestellungen konnten nicht geladen werden.");
  const terminalOrderIds = [
    ...new Set(
      (terminalEventsResult.data ?? []).map((entry) => entry.order_id),
    ),
  ];
  let terminalRows: OrderRow[] = [];
  if (terminalOrderIds.length > 0) {
    let terminalQuery = admin
      .from("orders")
      .select(orderSelect)
      .in("id", terminalOrderIds)
      .in("status", ["completed", "cancelled"]);
    if (locationIds)
      terminalQuery = terminalQuery.in("location_id", locationIds);
    const terminalResult = await terminalQuery;
    if (terminalResult.error)
      throw new Error(
        "Abgeschlossene Bestellungen konnten nicht geladen werden.",
      );
    terminalRows = terminalResult.data ?? [];
  }
  const mapped = await mapOrders([
    ...(activeResult.data ?? []),
    ...terminalRows,
  ]);
  const active = mapped.filter(
    (order) => !["completed", "cancelled"].includes(order.status),
  );
  const terminal = mapped
    .filter((order) => ["completed", "cancelled"].includes(order.status))
    .sort((left, right) =>
      (right.terminalAt ?? "").localeCompare(left.terminalAt ?? ""),
    )
    .slice(0, 20);
  return [...active, ...terminal];
}

export async function getAdminOrderById(id: string) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("orders")
    .select(orderSelect)
    .eq("id", id)
    .maybeSingle();
  if (error || !data) return null;
  return (await mapOrders([data]))[0] ?? null;
}

export const historyFilterSchema = z.object({
  q: z.string().trim().max(120).optional().default(""),
  from: z.string().date().optional(),
  to: z.string().date().optional(),
  status: z
    .enum([
      "all",
      "pending_payment",
      "new",
      "accepted",
      "preparing",
      "ready",
      "out_for_delivery",
      "completed",
      "cancelled",
    ])
    .default("all"),
  type: z.enum(["all", "pickup", "delivery"]).default("all"),
  payment: z
    .enum(["all", "unpaid", "paid", "refunded", "failed"])
    .default("all"),
});

export type HistoryFilters = z.infer<typeof historyFilterSchema>;

export async function getOrderHistory(
  locationIds: string[] | null,
  input: unknown,
) {
  const filters = historyFilterSchema.parse(input);
  const admin = createAdminClient();
  let query = admin
    .from("orders")
    .select(orderSelect)
    .order("created_at", { ascending: false })
    .limit(1000);
  if (locationIds) query = query.in("location_id", locationIds);
  if (filters.from) query = query.gte("order_date", filters.from);
  if (filters.to) query = query.lte("order_date", filters.to);
  if (filters.status !== "all") query = query.eq("status", filters.status);
  if (filters.type !== "all") query = query.eq("type", filters.type);
  if (filters.payment !== "all")
    query = query.eq("payment_status", filters.payment);
  if (filters.q) {
    const search = filters.q.replace(/[,%()]/g, " ").trim();
    if (search)
      query = query.or(
        `order_number.ilike.%${search}%,guest_name.ilike.%${search}%,guest_email.ilike.%${search}%,guest_phone.ilike.%${search}%`,
      );
  }
  const { data, error } = await query;
  if (error) throw new Error("Bestellverlauf konnte nicht geladen werden.");
  return { filters, orders: await mapOrders(data) };
}

export async function getRevenueOrders(locationIds: string[] | null) {
  const admin = createAdminClient();
  const since = new Date(Date.now() - 31 * 86_400_000).toISOString();
  let query = admin
    .from("orders")
    .select(
      "id,location_id,total_cents,payment_status,status,created_at,locations!orders_location_id_fkey(name)",
    )
    .gte("created_at", since)
    .neq("status", "cancelled")
    .order("created_at");
  if (locationIds) query = query.in("location_id", locationIds);
  const { data, error } = await query;
  if (error) throw new Error("Umsatzdaten konnten nicht geladen werden.");
  return data.map((order) => ({
    id: order.id,
    locationId: order.location_id,
    locationName: order.locations?.name ?? "",
    totalCents: order.total_cents,
    paymentStatus: order.payment_status,
    createdAt: order.created_at,
  }));
}
