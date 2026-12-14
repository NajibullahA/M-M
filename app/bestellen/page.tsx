import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import {
  LocationCard,
  LocationCardsSkeleton,
} from "@/components/location-card";
import { Badge } from "@/components/ui/badge";
import { getActiveLocations } from "@/lib/data/locations";
import { LOCATION_COOKIE } from "@/lib/location-cookie";
import { de } from "@/messages/de";

export const metadata: Metadata = { title: de.ordering.select.title };

async function BranchPicker({
  searchParams,
}: {
  searchParams: Promise<{ wechseln?: string }>;
}) {
  const [locations, cookieStore, query] = await Promise.all([
    getActiveLocations(),
    cookies(),
    searchParams,
  ]);

  if (locations.length === 1) {
    redirect(`/bestellen/auswaehlen/${locations[0].slug}`);
  }

  const rememberedSlug = cookieStore.get(LOCATION_COOKIE)?.value;
  const rememberedLocation = locations.find(
    (location) => location.slug === rememberedSlug,
  );
  if (rememberedLocation && query.wechseln !== "1") {
    redirect(`/bestellen/${rememberedLocation.slug}`);
  }

  if (locations.length === 0) {
    return (
      <p className="text-charcoal/60 rounded-2xl bg-white p-8 text-center font-bold">
        {de.ordering.select.empty}
      </p>
    );
  }

  return (
    <div className="grid gap-5 md:grid-cols-2">
      {locations.map((location) => (
        <LocationCard key={location.id} location={location} />
      ))}
    </div>
  );
}

export default function OrderPage({
  searchParams,
}: {
  searchParams: Promise<{ wechseln?: string }>;
}) {
  return (
    <main id="main-content" className="flex-1 py-14 sm:py-20">
      <div className="site-container">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <Badge>{de.ordering.select.eyebrow}</Badge>
          <h1 className="font-display mt-5 text-6xl leading-none sm:text-7xl">
            {de.ordering.select.title}
          </h1>
          <p className="text-charcoal/65 mt-4 leading-7">
            {de.ordering.select.description}
          </p>
        </div>
        <Suspense fallback={<LocationCardsSkeleton />}>
          <BranchPicker searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
