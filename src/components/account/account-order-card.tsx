import { ReorderButton } from "@/components/account/reorder-button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { AccountOrder } from "@/lib/account/data";
import { formatBerlinDateTime } from "@/lib/date-time";
import { formatEuro } from "@/lib/money";
import { de } from "@/messages/de";

export function AccountOrderCard({ order }: { order: AccountOrder }) {
  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl">#{order.orderNumber}</h2>
          <p className="text-charcoal/55 text-sm">
            {order.locationName} · {formatBerlinDateTime(order.createdAt)}
          </p>
        </div>
        <Badge>{de.ordering.orderStatus[order.status]}</Badge>
      </div>
      <div className="mt-3 flex justify-between gap-4 font-bold">
        <span>
          {order.type === "delivery"
            ? de.admin.orders.delivery
            : de.admin.orders.pickup}
        </span>
        <span>{formatEuro(order.totalCents)}</span>
      </div>
      <details className="mt-4">
        <summary className="cursor-pointer font-black underline underline-offset-4">
          {de.auth.account.orderHistory.details}
        </summary>
        <div className="mt-4 grid gap-5">
          <div className="grid gap-3">
            {order.items.map((item) => {
              const groups = new Map<string, string[]>();
              for (const option of item.options) {
                const group = option.groupName || de.admin.orders.options;
                groups.set(group, [...(groups.get(group) ?? []), option.name]);
              }
              return (
                <article key={item.id} className="bg-cream rounded-xl p-3">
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
                  {[...groups].map(([group, names]) => (
                    <p key={group} className="mt-1 text-xs">
                      <strong>{group}:</strong> {names.join(", ")}
                    </p>
                  ))}
                  {item.note && <p className="mt-2 text-xs">{item.note}</p>}
                </article>
              );
            })}
          </div>
          {order.deliveryAddress && (
            <p>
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
          {order.notes && (
            <p>
              <strong>{de.admin.orders.orderNotes}:</strong> {order.notes}
            </p>
          )}
          <dl className="grid gap-2 border-t pt-4">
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
            <div className="flex justify-between font-black">
              <dt>{de.admin.orders.totals.total}</dt>
              <dd>{formatEuro(order.totalCents)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>{de.admin.orders.payment}</dt>
              <dd>{de.admin.orders.paymentStatus[order.paymentStatus]}</dd>
            </div>
          </dl>
          <ol className="grid gap-2 border-t pt-4">
            {order.history.map((entry) => (
              <li key={entry.id} className="border-charcoal/10 border-l-4 pl-3">
                <strong>{de.ordering.orderStatus[entry.status]}</strong>
                <br />
                <span className="text-charcoal/55 text-xs">
                  {formatBerlinDateTime(entry.changedAt)}
                </span>
                {entry.reason && <p className="text-sm">{entry.reason}</p>}
              </li>
            ))}
          </ol>
        </div>
      </details>
      <ReorderButton orderId={order.id} />
    </Card>
  );
}
