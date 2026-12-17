import type { Metadata } from "next";
import { Suspense } from "react";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { resolveAdminBranchSelection } from "@/lib/admin/context";
import { getRevenueOrders } from "@/lib/admin/orders";
import { berlinDateKey } from "@/lib/date-time";
import { formatEuro } from "@/lib/money";
import { de } from "@/messages/de";

export const metadata: Metadata = { title: de.admin.revenue.title };

type RevenueOrder = Awaited<ReturnType<typeof getRevenueOrders>>[number];

function sumAll(orders: RevenueOrder[]) {
  return orders.reduce((total, order) => total + order.totalCents, 0);
}

function paidOrders(orders: RevenueOrder[]) {
  return orders.filter((order) => order.paymentStatus === "paid");
}

function averageCents(total: number, count: number) {
  if (count === 0) return 0;
  return Number(
    (BigInt(total) * BigInt(2) + BigInt(count)) / (BigInt(count) * BigInt(2)),
  );
}

function Metric({ title, orders }: { title: string; orders: RevenueOrder[] }) {
  const revenueOrders = paidOrders(orders);
  const total = sumAll(revenueOrders);
  return (
    <Card className="p-5">
      <p className="text-charcoal/55 text-sm font-bold">{title}</p>
      <p className="font-display mt-2 text-4xl">{formatEuro(total)}</p>
      <p className="text-charcoal/60 mt-2 text-sm">
        {revenueOrders.length} {de.admin.revenue.orders} ·{" "}
        {de.admin.revenue.average}:{" "}
        {formatEuro(averageCents(total, revenueOrders.length))}
      </p>
    </Card>
  );
}

async function RevenueContent({
  searchParams,
}: {
  searchParams: Promise<{ branch?: string }>;
}) {
  const query = await searchParams;
  const { selection, locations } = await resolveAdminBranchSelection(
    query.branch,
  );
  if (!selection) return <Card className="mt-6">{de.admin.noBranch}</Card>;
  const orders = await getRevenueOrders(
    selection === "all" ? null : [selection],
  );
  const now = new Date();
  const nowMs = now.getTime();
  const todayKey = berlinDateKey(now);
  const sevenCutoff = nowMs - 7 * 86_400_000;
  const thirtyCutoff = nowMs - 30 * 86_400_000;
  const today = orders.filter(
    (order) => berlinDateKey(order.createdAt) === todayKey,
  );
  const seven = orders.filter(
    (order) => new Date(order.createdAt).getTime() >= sevenCutoff,
  );
  const thirty = orders.filter(
    (order) => new Date(order.createdAt).getTime() >= thirtyCutoff,
  );
  const paid = thirty.filter((order) => order.paymentStatus === "paid");
  const unpaid = thirty.filter((order) => order.paymentStatus === "unpaid");
  const chartDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(nowMs - (6 - index) * 86_400_000);
    const key = berlinDateKey(date);
    return {
      key,
      label: new Intl.DateTimeFormat("de-DE", {
        timeZone: "Europe/Berlin",
        weekday: "short",
      }).format(date),
      value: sumAll(
        paidOrders(
          orders.filter((order) => berlinDateKey(order.createdAt) === key),
        ),
      ),
    };
  });
  const max = Math.max(...chartDays.map((day) => day.value), 1);
  const branchRows = locations
    .map((location) => ({
      location,
      orders: thirty.filter((order) => order.locationId === location.id),
    }))
    .filter((row) => row.orders.length > 0);
  return (
    <div className="mt-7 grid gap-6">
      <div className="grid gap-4 md:grid-cols-3">
        <Metric title={de.admin.revenue.today} orders={today} />
        <Metric title={de.admin.revenue.sevenDays} orders={seven} />
        <Metric title={de.admin.revenue.thirtyDays} orders={thirty} />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="p-5">
          <p className="font-bold">{de.admin.revenue.paid}</p>
          <p className="font-display mt-2 text-4xl">
            {formatEuro(sumAll(paid))}
          </p>
          <p>
            {paid.length} {de.admin.revenue.orders}
          </p>
        </Card>
        <Card className="p-5">
          <p className="font-bold">{de.admin.revenue.unpaid}</p>
          <p className="font-display mt-2 text-4xl">
            {formatEuro(sumAll(unpaid))}
          </p>
          <p>
            {unpaid.length} {de.admin.revenue.orders}
          </p>
        </Card>
      </div>
      <Card>
        <h2 className="font-display text-3xl">{de.admin.revenue.chart}</h2>
        <div
          className="mt-6 flex h-56 items-end gap-3"
          role="img"
          aria-label={de.admin.revenue.chart}
        >
          {chartDays.map((day) => {
            const height = Number(
              (BigInt(day.value) * BigInt(100)) / BigInt(max),
            );
            return (
              <div
                key={day.key}
                className="flex h-full flex-1 flex-col items-center justify-end gap-2"
              >
                <span className="text-xs font-bold">
                  {formatEuro(day.value)}
                </span>
                <div
                  className="bg-ember w-full max-w-16 rounded-t-xl"
                  style={{
                    height: `${Math.max(height, day.value > 0 ? 4 : 0)}%`,
                  }}
                />
                <span className="text-sm font-bold">{day.label}</span>
              </div>
            );
          })}
        </div>
      </Card>
      {selection === "all" && branchRows.length > 0 && (
        <Card>
          <h2 className="font-display text-3xl">{de.admin.revenue.byBranch}</h2>
          <div className="mt-4 grid gap-3">
            {branchRows.map(({ location, orders: branchOrders }) => (
              <div
                key={location.id}
                className="bg-cream flex justify-between rounded-xl p-4"
              >
                <span className="font-bold">{location.name}</span>
                <span>
                  {branchOrders.length} {de.admin.revenue.orders} ·{" "}
                  <strong>
                    {formatEuro(sumAll(paidOrders(branchOrders)))}
                  </strong>
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}
      {orders.length === 0 && (
        <p className="text-charcoal/55 text-center">{de.admin.revenue.empty}</p>
      )}
    </div>
  );
}

export default function AdminRevenuePage({
  searchParams,
}: {
  searchParams: Promise<{ branch?: string }>;
}) {
  return (
    <main id="main-content">
      <h1 className="font-display text-5xl">{de.admin.revenue.title}</h1>
      <p className="text-charcoal/60 mt-2">{de.admin.revenue.description}</p>
      <Suspense fallback={<Skeleton className="mt-7 h-[35rem]" />}>
        <RevenueContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
