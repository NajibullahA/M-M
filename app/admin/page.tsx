import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { LiveOrderBoard } from "@/components/admin/live-order-board";
import { buttonClassName } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { resolveAdminBranchSelection } from "@/lib/admin/context";
import { getLiveAdminOrders } from "@/lib/admin/orders";
import { de } from "@/messages/de";

export const metadata: Metadata = { title: de.admin.dashboard.title };

async function OrdersContent({
  searchParams,
}: {
  searchParams: Promise<{ branch?: string }>;
}) {
  const query = await searchParams;
  const { selection, locations } = await resolveAdminBranchSelection(
    query.branch,
  );
  if (!selection) return <Card className="mt-6">{de.admin.noBranch}</Card>;
  const allBranches = selection === "all";
  const orders = await getLiveAdminOrders(allBranches ? null : [selection]);
  return (
    <>
      <div className="mt-5 flex justify-end">
        <Link
          href={`/admin/bestellungen/verlauf?branch=${selection}`}
          className={buttonClassName({ variant: "secondary", size: "sm" })}
        >
          {de.admin.orders.history}
        </Link>
      </div>
      <LiveOrderBoard
        orders={orders}
        locationId={allBranches ? null : selection}
        showBranch={allBranches && locations.length > 1}
        historyHref={`/admin/bestellungen/verlauf?branch=${selection}`}
      />
    </>
  );
}

export default function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ branch?: string }>;
}) {
  return (
    <main id="main-content">
      <p className="text-ember text-sm font-black tracking-widest uppercase">
        {de.admin.orders.live}
      </p>
      <h1 className="font-display text-5xl">{de.admin.dashboard.title}</h1>
      <p className="text-charcoal/60 mt-2">{de.admin.dashboard.description}</p>
      <Suspense fallback={<Skeleton className="mt-7 h-[42rem]" />}>
        <OrdersContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
