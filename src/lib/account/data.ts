import "server-only";

import { requireAccountUser } from "@/lib/account/context";
import { parseOrderOptions } from "@/lib/orders/snapshots";
import { createAdminClient } from "@/lib/supabase/admin";

export async function getAccountOverview() {
  const currentUser = await requireAccountUser();
  const admin = createAdminClient();
  const [addressesResult, linkableResult] = await Promise.all([
    admin
      .from("saved_delivery_addresses")
      .select(
        "id,label,full_name,address_line1,address_line2,postal_code,city,is_default",
      )
      .eq("user_id", currentUser.user.id)
      .order("is_default", { ascending: false })
      .order("created_at"),
    admin.rpc("count_linkable_guest_orders", {
      p_user_id: currentUser.user.id,
    }),
  ]);
  if (addressesResult.error || linkableResult.error)
    throw new Error("Kontodaten konnten nicht geladen werden.");
  return {
    currentUser,
    addresses: addressesResult.data,
    linkableGuestOrders: linkableResult.data ?? 0,
  };
}

const accountOrderSelect = `id,order_number,location_id,status,payment_status,type,delivery_address_line1,delivery_address_line2,delivery_postal_code,delivery_city,requested_time,notes,created_at,subtotal_cents,deposit_cents,delivery_fee_cents,total_cents,cancellation_reason,locations!orders_location_id_fkey(name,slug),order_items(id,item_number_snapshot,name_snapshot,note,quantity,options_snapshot,line_total_cents,line_deposit_cents),order_status_history(id,status,reason,changed_at)`;

export async function getAccountOrders() {
  const currentUser = await requireAccountUser();
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("orders")
    .select(accountOrderSelect)
    .eq("user_id", currentUser.user.id)
    .order("created_at", { ascending: false });
  if (error) throw new Error("Bestellungen konnten nicht geladen werden.");
  return data.map((order) => ({
    id: order.id,
    orderNumber: order.order_number,
    locationId: order.location_id,
    locationName: order.locations?.name ?? "",
    locationSlug: order.locations?.slug ?? "",
    status: order.status,
    paymentStatus: order.payment_status,
    type: order.type,
    requestedTime: order.requested_time,
    notes: order.notes,
    createdAt: order.created_at,
    subtotalCents: order.subtotal_cents,
    depositCents: order.deposit_cents,
    deliveryFeeCents: order.delivery_fee_cents,
    totalCents: order.total_cents,
    cancellationReason: order.cancellation_reason,
    deliveryAddress: [
      order.delivery_address_line1,
      order.delivery_address_line2,
      [order.delivery_postal_code, order.delivery_city]
        .filter(Boolean)
        .join(" "),
    ]
      .filter(Boolean)
      .join(", "),
    items: order.order_items.map((item) => ({
      id: item.id,
      itemNumber: item.item_number_snapshot,
      name: item.name_snapshot,
      note: item.note,
      quantity: item.quantity,
      lineTotalCents: item.line_total_cents,
      lineDepositCents: item.line_deposit_cents,
      options: parseOrderOptions(item.options_snapshot),
    })),
    history: [...order.order_status_history]
      .sort((left, right) => left.changed_at.localeCompare(right.changed_at))
      .map((entry) => ({
        id: entry.id,
        status: entry.status,
        reason: entry.reason,
        changedAt: entry.changed_at,
      })),
  }));
}

export type AccountOrder = Awaited<ReturnType<typeof getAccountOrders>>[number];
