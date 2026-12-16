import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { buttonClassName } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { resolveAdminBranchSelection } from "@/lib/admin/context";
import { getOrderHistory, historyFilterSchema } from "@/lib/admin/orders";
import { formatBerlinDateTime } from "@/lib/date-time";
import { formatEuro } from "@/lib/money";
import { de } from "@/messages/de";

export const metadata: Metadata = { title: de.admin.orders.historyPage.title };

type HistoryQuery = {
  branch?: string;
  q?: string;
  from?: string;
  to?: string;
  status?: string;
  type?: string;
  payment?: string;
};

function filterUrl(query: HistoryQuery) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query))
    if (value) params.set(key, value);
  return params.toString();
}

async function HistoryContent({
  searchParams,
}: {
  searchParams: Promise<HistoryQuery>;
}) {
  const query = await searchParams;
  const { selection, locations } = await resolveAdminBranchSelection(
    query.branch,
  );
  if (!selection) return <Card className="mt-6">{de.admin.noBranch}</Card>;
  const parsed = historyFilterSchema.safeParse(query);
  const input = parsed.success ? parsed.data : historyFilterSchema.parse({});
  const { orders } = await getOrderHistory(
    selection === "all" ? null : [selection],
    input,
  );
  const showBranch = selection === "all" && locations.length > 1;
  const exportQuery = filterUrl({ ...query, branch: selection });
  return (
    <>
      <Card className="mt-6 p-5">
        <form className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
          <input type="hidden" name="branch" value={selection} />
          <label className="text-sm font-bold md:col-span-2 xl:col-span-2">
            {de.admin.orders.historyPage.search}
            <input
              name="q"
              defaultValue={input.q}
              className="border-charcoal/15 mt-1 min-h-11 w-full rounded-xl border-2 px-3 font-normal"
            />
          </label>
          <label className="text-sm font-bold">
            {de.admin.orders.historyPage.from}
            <input
              type="date"
              name="from"
              defaultValue={input.from}
              className="border-charcoal/15 mt-1 min-h-11 w-full rounded-xl border-2 px-3 font-normal"
            />
          </label>
          <label className="text-sm font-bold">
            {de.admin.orders.historyPage.to}
            <input
              type="date"
              name="to"
              defaultValue={input.to}
              className="border-charcoal/15 mt-1 min-h-11 w-full rounded-xl border-2 px-3 font-normal"
            />
          </label>
          <label className="text-sm font-bold">
            {de.admin.orders.historyPage.status}
            <select
              name="status"
              defaultValue={input.status}
              className="border-charcoal/15 mt-1 min-h-11 w-full rounded-xl border-2 px-3 font-normal"
            >
              <option value="all">{de.admin.orders.historyPage.all}</option>
              {Object.entries(de.ordering.orderStatus).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-bold">
            {de.admin.orders.historyPage.type}
            <select
              name="type"
              defaultValue={input.type}
              className="border-charcoal/15 mt-1 min-h-11 w-full rounded-xl border-2 px-3 font-normal"
            >
              <option value="all">{de.admin.orders.historyPage.all}</option>
              <option value="pickup">{de.admin.orders.pickup}</option>
              <option value="delivery">{de.admin.orders.delivery}</option>
            </select>
          </label>
          <label className="text-sm font-bold">
            {de.admin.orders.historyPage.payment}
            <select
              name="payment"
              defaultValue={input.payment}
              className="border-charcoal/15 mt-1 min-h-11 w-full rounded-xl border-2 px-3 font-normal"
            >
              <option value="all">{de.admin.orders.historyPage.all}</option>
              {Object.entries(de.admin.orders.paymentStatus).map(
                ([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ),
              )}
            </select>
          </label>
          <div className="flex items-end gap-2 xl:col-span-2">
            <button className={buttonClassName({ size: "sm" })}>
              {de.admin.orders.historyPage.filter}
            </button>
            <a
              href={`/admin/bestellungen/verlauf/export?${exportQuery}`}
              className={buttonClassName({ variant: "secondary", size: "sm" })}
            >
              {de.admin.orders.historyPage.export}
            </a>
          </div>
        </form>
      </Card>
      <div className="mt-5 overflow-x-auto rounded-3xl bg-white shadow-sm">
        <table className="w-full min-w-[850px] text-left text-sm">
          <thead className="bg-charcoal text-cream">
            <tr>
              <th className="p-4">#</th>
              {showBranch && <th className="p-4">{de.admin.orders.branch}</th>}
              <th className="p-4">{de.admin.orders.orderedAt}</th>
              <th className="p-4">{de.admin.orders.customer}</th>
              <th className="p-4">{de.admin.orders.historyPage.type}</th>
              <th className="p-4">{de.admin.orders.historyPage.status}</th>
              <th className="p-4">{de.admin.orders.payment}</th>
              <th className="p-4 text-right">{de.admin.orders.totals.total}</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id} className="border-charcoal/10 border-b">
                <td className="p-4 font-black">{order.orderNumber}</td>
                {showBranch && <td className="p-4">{order.locationName}</td>}
                <td className="p-4">{formatBerlinDateTime(order.createdAt)}</td>
                <td className="p-4">
                  {order.customer.name ?? "–"}
                  <br />
                  <span className="text-charcoal/50">
                    {order.customer.phone ?? order.customer.email}
                  </span>
                </td>
                <td className="p-4">
                  {order.type === "delivery"
                    ? de.admin.orders.delivery
                    : de.admin.orders.pickup}
                </td>
                <td className="p-4">{de.ordering.orderStatus[order.status]}</td>
                <td className="p-4">
                  {de.admin.orders.paymentStatus[order.paymentStatus]}
                </td>
                <td className="p-4 text-right font-black">
                  {formatEuro(order.totalCents)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {orders.length === 0 && (
          <p className="text-charcoal/55 p-10 text-center">
            {de.admin.orders.historyPage.noResults}
          </p>
        )}
      </div>
    </>
  );
}

export default function OrderHistoryPage({
  searchParams,
}: {
  searchParams: Promise<HistoryQuery>;
}) {
  return (
    <main id="main-content">
      <Link href="/admin" className="font-bold underline">
        ← {de.admin.orders.historyPage.back}
      </Link>
      <h1 className="font-display mt-4 text-5xl">
        {de.admin.orders.historyPage.title}
      </h1>
      <p className="text-charcoal/60 mt-2">
        {de.admin.orders.historyPage.description}
      </p>
      <Suspense fallback={<Skeleton className="mt-6 h-[35rem]" />}>
        <HistoryContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
