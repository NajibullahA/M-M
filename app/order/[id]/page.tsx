import { Suspense } from "react";
import type { Metadata } from "next";

import { OrderStatus } from "@/components/order-status";
import { Skeleton } from "@/components/ui/skeleton";
import { de } from "@/messages/de";

export const metadata: Metadata = { robots: { index: false, follow: false } };

async function OrderContent({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const [{ id }, { token }] = await Promise.all([params, searchParams]);
  return <OrderStatus id={id} token={token} />;
}

export default function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  return (
    <main id="main-content" className="site-container flex-1 py-14">
      <h1 className="font-display text-6xl">
        {de.ordering.confirmation.title}
      </h1>
      <p className="text-charcoal/60 mt-3 mb-8">
        {de.ordering.confirmation.description}
      </p>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <OrderContent params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
