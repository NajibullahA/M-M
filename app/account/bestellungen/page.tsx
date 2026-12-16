import type { Metadata } from "next";
import { Suspense } from "react";

import { AccountNav } from "@/components/account/account-nav";
import { AccountOrderCard } from "@/components/account/account-order-card";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getAccountOrders } from "@/lib/account/data";
import { de } from "@/messages/de";

export const metadata: Metadata = { title: de.auth.account.orderHistory.title };

async function OrdersContent() {
  const orders = await getAccountOrders();
  if (orders.length === 0)
    return (
      <Card className="text-charcoal/55 mt-8 text-center">
        {de.auth.account.orderHistory.empty}
      </Card>
    );
  return (
    <div className="mt-8 grid gap-5">
      {orders.map((order) => (
        <AccountOrderCard key={order.id} order={order} />
      ))}
    </div>
  );
}

export default function AccountOrdersPage() {
  return (
    <main id="main-content" className="flex-1 py-14 sm:py-20">
      <div className="site-container max-w-4xl">
        <Badge>{de.nav.myAccount}</Badge>
        <h1 className="font-display mt-5 text-6xl leading-none sm:text-7xl">
          {de.auth.account.orderHistory.title}
        </h1>
        <p className="text-charcoal/65 mt-4">
          {de.auth.account.orderHistory.description}
        </p>
        <AccountNav />
        <Suspense fallback={<Skeleton className="mt-8 h-96" />}>
          <OrdersContent />
        </Suspense>
      </div>
    </main>
  );
}
