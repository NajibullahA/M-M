"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

import {
  transitionOrderAction,
  undoCompletedOrderAction,
} from "@/actions/admin-orders";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatBerlinDateTime, formatBerlinTime } from "@/lib/date-time";
import type { AdminOrder, OrderOptionSnapshot } from "@/lib/admin/orders";
import { nextOrderStatus, type OrderStatus } from "@/lib/admin/order-workflow";
import { formatEuro } from "@/lib/money";
import { de } from "@/messages/de";

function groupedOptions(options: OrderOptionSnapshot[]) {
  const groups = new Map<string, string[]>();
  for (const option of options) {
    const group = option.groupName || de.admin.orders.options;
    groups.set(group, [...(groups.get(group) ?? []), option.name]);
  }
  return [...groups.entries()];
}

export function OrderCard({
  order,
  showBranch,
  highlighted,
  onAcknowledge,
}: {
  order: AdminOrder;
  showBranch: boolean;
  highlighted: boolean;
  onAcknowledge: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();
  const next = nextOrderStatus(order.status, order.type);
  const nextLabel = next
    ? (de.admin.orders.advance as Partial<Record<OrderStatus, string>>)[next]
    : undefined;

  const transition = (status: NonNullable<typeof next> | "cancelled") => {
    setError(false);
    startTransition(async () => {
      const result = await transitionOrderAction({
        orderId: order.id,
        status,
        reason,
      });
      if (!result.ok) setError(true);
      else {
        if (status === "accepted") onAcknowledge();
        setCancelOpen(false);
        setReason("");
      }
    });
  };

  const undoCompletion = () => {
    setError(false);
    startTransition(async () => {
      const result = await undoCompletedOrderAction({ orderId: order.id });
      if (!result.ok) setError(true);
    });
  };

  return (
    <Card
      className={`p-4 transition ${highlighted ? "ring-ember bg-orange-50 ring-4" : ""}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-3xl">#{order.orderNumber}</p>
          <p className="text-charcoal/55 text-sm">
            {formatBerlinTime(order.createdAt)} ·{" "}
            {order.type === "delivery"
              ? de.admin.orders.delivery
              : de.admin.orders.pickup}
          </p>
        </div>
        <Badge>{de.ordering.orderStatus[order.status]}</Badge>
      </div>
      {showBranch && (
        <p className="bg-charcoal/5 mt-3 rounded-lg px-3 py-2 text-sm font-bold">
          {order.locationName}
        </p>
      )}
      <div className="mt-3 flex justify-between gap-3 text-sm">
        <span className="font-bold">{order.customer.name ?? "–"}</span>
        <span className="font-black">{formatEuro(order.totalCents)}</span>
      </div>
      {highlighted && next === "accepted" && (
        <Button
          size="sm"
          className="mt-3 w-full"
          disabled={pending}
          onClick={() => transition("accepted")}
        >
          {de.admin.orders.acceptOrder}
        </Button>
      )}
      <button
        type="button"
        className="focus-visible:outline-ember mt-3 w-full rounded-lg py-2 text-left text-sm font-black underline underline-offset-4 focus-visible:outline-2"
        onClick={() => {
          setExpanded((value) => !value);
          if (highlighted) onAcknowledge();
        }}
        aria-expanded={expanded}
      >
        {de.admin.orders.details}
      </button>
      {expanded && (
        <div className="border-charcoal/10 mt-3 grid gap-4 border-t pt-4 text-sm">
          <section>
            <h3 className="font-black">{de.admin.orders.customer}</h3>
            <p>{order.customer.name ?? "–"}</p>
            {order.customer.phone && (
              <a
                className="block underline"
                href={`tel:${order.customer.phone}`}
              >
                {order.customer.phone}
              </a>
            )}
            {order.customer.email && (
              <a
                className="block underline"
                href={`mailto:${order.customer.email}`}
              >
                {order.customer.email}
              </a>
            )}
            {order.deliveryAddress && (
              <p className="mt-2">
                <strong>{de.admin.orders.address}:</strong>{" "}
                {order.deliveryAddress}
              </p>
            )}
            {order.requestedTime && (
              <p>
                <strong>{de.admin.orders.requestedTime}:</strong>{" "}
                {formatBerlinDateTime(order.requestedTime)}
              </p>
            )}
          </section>
          <section className="grid gap-3">
            {order.items.map((item) => (
              <div key={item.id} className="bg-cream rounded-xl p-3">
                <div className="flex justify-between gap-3 font-black">
                  <span>
                    {item.quantity}×{" "}
                    {item.itemNumber ? `${item.itemNumber} · ` : ""}
                    {item.name}
                  </span>
                  <span>
                    {formatEuro(item.lineTotalCents + item.lineDepositCents)}
                  </span>
                </div>
                {groupedOptions(item.options).map(([group, names]) => (
                  <p key={group} className="mt-1 text-xs">
                    <strong>{group}:</strong> {names.join(", ")}
                  </p>
                ))}
                {item.note && (
                  <p className="text-ember mt-2 text-xs font-bold">
                    {de.admin.orders.itemNote}: {item.note}
                  </p>
                )}
              </div>
            ))}
          </section>
          {order.notes && (
            <p className="bg-sun/30 rounded-xl p-3">
              <strong>{de.admin.orders.orderNotes}:</strong> {order.notes}
            </p>
          )}
          <dl className="grid gap-1 border-t pt-3">
            <div className="flex justify-between">
              <dt>{de.admin.orders.totals.subtotal}</dt>
              <dd>{formatEuro(order.subtotalCents)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>{de.admin.orders.totals.deposit}</dt>
              <dd>{formatEuro(order.depositCents)}</dd>
            </div>
            {order.type === "delivery" && (
              <div className="flex justify-between">
                <dt>{de.admin.orders.totals.delivery}</dt>
                <dd>{formatEuro(order.deliveryFeeCents)}</dd>
              </div>
            )}
            <div className="flex justify-between text-base font-black">
              <dt>{de.admin.orders.totals.total}</dt>
              <dd>{formatEuro(order.totalCents)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>{de.admin.orders.payment}</dt>
              <dd>{de.admin.orders.paymentStatus[order.paymentStatus]}</dd>
            </div>
          </dl>
          <ol className="border-charcoal/10 grid gap-1 border-t pt-3">
            {order.history.map((entry) => (
              <li key={entry.id}>
                {formatBerlinDateTime(entry.changedAt)} ·{" "}
                {de.ordering.orderStatus[entry.status]}
                {entry.reason ? ` – ${entry.reason}` : ""}
              </li>
            ))}
          </ol>
          <Link
            className="font-black underline"
            href={`/admin/bestellungen/${order.id}/drucken`}
            target="_blank"
          >
            {de.admin.orders.print}
          </Link>
        </div>
      )}
      <div className="mt-4 grid gap-2">
        {next && nextLabel && !(highlighted && next === "accepted") && (
          <Button disabled={pending} onClick={() => transition(next)}>
            {nextLabel}
          </Button>
        )}
        {order.status === "completed" && order.canUndoCompleted && (
          <Button
            variant="secondary"
            disabled={pending}
            onClick={undoCompletion}
          >
            {de.admin.orders.undo}
          </Button>
        )}
        {order.status !== "completed" && order.status !== "cancelled" && (
          <Button
            variant="ghost"
            disabled={pending}
            onClick={() => setCancelOpen((value) => !value)}
          >
            {de.admin.orders.cancel}
          </Button>
        )}
        {cancelOpen && (
          <div className="grid gap-2">
            <label className="text-sm font-bold">
              {de.admin.orders.cancelReason}
              <textarea
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder={de.admin.orders.cancelPlaceholder}
                className="border-charcoal/20 mt-1 min-h-20 w-full rounded-xl border-2 p-3"
              />
            </label>
            <Button
              variant="secondary"
              disabled={pending || reason.trim().length < 3}
              onClick={() => transition("cancelled")}
            >
              {de.admin.orders.cancelConfirm}
            </Button>
          </div>
        )}
        {error && (
          <p role="alert" className="text-ember text-sm font-bold">
            {de.admin.orders.transitionError}
          </p>
        )}
      </div>
    </Card>
  );
}
