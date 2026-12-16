"use client";

import { useEffect, useState } from "react";

import { formatEuro } from "@/lib/money";
import { de } from "@/messages/de";

type OrderView = {
  id: string;
  order_number: string;
  status: keyof typeof de.ordering.orderStatus;
  subtotal_cents: number;
  deposit_cents: number;
  delivery_fee_cents: number;
  total_cents: number;
  order_items: Array<{
    id: string;
    item_number_snapshot: string | null;
    name_snapshot: string;
    note: string | null;
    quantity: number;
    options_snapshot: unknown;
    line_total_cents: number;
    line_deposit_cents: number;
  }>;
  order_status_history: Array<{
    id: string;
    status: keyof typeof de.ordering.orderStatus;
    reason: string | null;
    changed_at: string;
  }>;
};

export function OrderStatus({ id, token }: { id: string; token?: string }) {
  const [order, setOrder] = useState<OrderView | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    const load = async () => {
      const query = token ? `?token=${encodeURIComponent(token)}` : "";
      const response = await fetch(`/api/orders/${id}${query}`, {
        cache: "no-store",
      });
      if (!active) return;
      if (response.ok) {
        setOrder(await response.json());
        setFailed(false);
      } else setFailed(true);
    };
    void load();
    const timer = window.setInterval(load, 5000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [id, token]);

  if (failed)
    return (
      <p role="alert" className="text-ember font-bold">
        {de.ordering.confirmation.notFound}
      </p>
    );
  if (!order) return <p>{de.ordering.confirmation.loading}</p>;
  return (
    <div className="grid gap-6">
      <div className="rounded-3xl bg-white p-6">
        <p className="text-charcoal/55 text-sm">
          {de.ordering.confirmation.orderNumber}
        </p>
        <p className="font-display text-4xl">{order.order_number}</p>
        <p className="bg-sun mt-4 inline-flex rounded-full px-4 py-2 font-black">
          {de.ordering.orderStatus[order.status]}
        </p>
      </div>
      <div className="rounded-3xl bg-white p-6">
        <h2 className="font-display text-3xl">
          {de.ordering.confirmation.summary}
        </h2>
        <div className="mt-4 grid gap-3">
          {order.order_items.map((item) => (
            <div key={item.id} className="grid gap-1">
              <div className="flex justify-between gap-4">
                <span>
                  {item.quantity}×{" "}
                  {item.item_number_snapshot
                    ? `${item.item_number_snapshot} · `
                    : ""}
                  {item.name_snapshot}
                </span>
                <span>
                  {formatEuro(item.line_total_cents + item.line_deposit_cents)}
                </span>
              </div>
              {item.note && (
                <p className="text-charcoal/55 text-sm">{item.note}</p>
              )}
            </div>
          ))}
        </div>
        <dl className="mt-5 grid gap-2 border-t pt-4">
          <div className="flex justify-between">
            <dt>{de.ordering.item.subtotal}</dt>
            <dd>{formatEuro(order.subtotal_cents)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>{de.ordering.item.deposit}</dt>
            <dd>{formatEuro(order.deposit_cents)}</dd>
          </div>
          {order.delivery_fee_cents > 0 && (
            <div className="flex justify-between">
              <dt>{de.ordering.cart.deliveryFee}</dt>
              <dd>{formatEuro(order.delivery_fee_cents)}</dd>
            </div>
          )}
          <div className="flex justify-between text-lg font-black">
            <dt>{de.ordering.cart.total}</dt>
            <dd>{formatEuro(order.total_cents)}</dd>
          </div>
        </dl>
      </div>
      <div className="rounded-3xl bg-white p-6">
        <h2 className="font-display text-3xl">
          {de.ordering.confirmation.history}
        </h2>
        <ol className="mt-4 grid gap-3">
          {[...order.order_status_history]
            .sort((left, right) =>
              left.changed_at.localeCompare(right.changed_at),
            )
            .map((entry) => (
              <li key={entry.id} className="border-charcoal/10 border-l-4 pl-4">
                <p className="font-black">
                  {de.ordering.orderStatus[entry.status]}
                </p>
                <p className="text-charcoal/55 text-sm">
                  {new Intl.DateTimeFormat("de-DE", {
                    timeZone: "Europe/Berlin",
                    dateStyle: "short",
                    timeStyle: "short",
                  }).format(new Date(entry.changed_at))}
                </p>
                {entry.reason && <p className="mt-1 text-sm">{entry.reason}</p>}
              </li>
            ))}
        </ol>
      </div>
    </div>
  );
}
