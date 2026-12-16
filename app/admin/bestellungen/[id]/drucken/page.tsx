import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { PrintButton } from "@/components/admin/print-button";
import { buttonClassName } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { requireAdmin } from "@/lib/admin/context";
import { getAdminOrderById } from "@/lib/admin/orders";
import { canAccessBranch } from "@/lib/admin/permissions";
import { formatBerlinDateTime } from "@/lib/date-time";
import { formatEuro } from "@/lib/money";
import { de } from "@/messages/de";

import "./print.css";

export const metadata: Metadata = { title: de.admin.orders.printView.title };

export default async function PrintOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const parsed = z
    .string()
    .uuid()
    .safeParse((await params).id);
  if (!parsed.success) notFound();
  const currentUser = await requireAdmin();
  const order = await getAdminOrderById(parsed.data);
  if (
    !order ||
    !canAccessBranch(
      currentUser.role,
      currentUser.accessibleLocationIds,
      order.locationId,
    )
  )
    notFound();
  return (
    <main id="main-content">
      <div className="print-controls mb-6 flex flex-wrap gap-3">
        <Link
          href="/admin"
          className={buttonClassName({ variant: "secondary" })}
        >
          ← {de.admin.orders.printView.back}
        </Link>
        <PrintButton />
      </div>
      <article className="thermal-ticket">
        <header className="border-b-2 border-dashed border-black pb-3 text-center">
          <h1 className="text-2xl font-black">
            {siteConfig.name.toUpperCase()}
          </h1>
          <p>{order.locationName}</p>
          <p className="mt-2 text-3xl font-black">#{order.orderNumber}</p>
          <p>{formatBerlinDateTime(order.createdAt)}</p>
          <p className="mt-1 text-lg font-black">
            {order.type === "delivery"
              ? de.admin.orders.delivery
              : de.admin.orders.pickup}
          </p>
        </header>
        <section className="border-b-2 border-dashed border-black py-3">
          <p className="font-black">{order.customer.name ?? "–"}</p>
          {order.customer.phone && <p>{order.customer.phone}</p>}
          {order.deliveryAddress && <p>{order.deliveryAddress}</p>}
          {order.requestedTime && (
            <p className="mt-2 font-black">
              {de.admin.orders.requestedTime}:{" "}
              {formatBerlinDateTime(order.requestedTime)}
            </p>
          )}
        </section>
        <section className="grid gap-4 border-b-2 border-dashed border-black py-4">
          {order.items.map((item) => {
            const groups = new Map<string, string[]>();
            for (const option of item.options) {
              const group = option.groupName || de.admin.orders.options;
              groups.set(group, [...(groups.get(group) ?? []), option.name]);
            }
            return (
              <div key={item.id}>
                <p className="text-base font-black">
                  {item.quantity}×{" "}
                  {item.itemNumber ? `${item.itemNumber} · ` : ""}
                  {item.name}
                </p>
                {[...groups].map(([group, names]) => (
                  <p key={group}>
                    ↳ {group}: {names.join(", ")}
                  </p>
                ))}
                {item.note && <p className="mt-1 font-black">! {item.note}</p>}
              </div>
            );
          })}
        </section>
        {order.notes && (
          <section className="border-b-2 border-dashed border-black py-3">
            <p className="font-black">{de.admin.orders.orderNotes}</p>
            <p>{order.notes}</p>
          </section>
        )}
        <dl className="grid gap-1 py-3">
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
          <div className="flex justify-between border-t border-black pt-1 text-base font-black">
            <dt>{de.admin.orders.totals.total}</dt>
            <dd>{formatEuro(order.totalCents)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>{de.admin.orders.payment}</dt>
            <dd>{de.admin.orders.paymentStatus[order.paymentStatus]}</dd>
          </div>
        </dl>
      </article>
    </main>
  );
}
