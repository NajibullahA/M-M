import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { buttonClassName } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { requireOwner } from "@/lib/admin/context";
import { getOwnerLocations } from "@/lib/admin/locations";
import { de } from "@/messages/de";

export const metadata: Metadata = { title: de.admin.locations.title };

async function LocationList({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireOwner();
  const [locations, query] = await Promise.all([
    getOwnerLocations(),
    searchParams,
  ]);
  const statusMessages: Record<string, string> = {
    created: de.admin.locations.created,
    saved: de.admin.locations.saved,
    deleted: de.admin.locations.deleted,
    archived: de.admin.locations.archivedMessage,
    "delete-error": de.admin.locations.deleteFailed,
  };
  return (
    <>
      {query.status && statusMessages[query.status] && (
        <p
          role="status"
          className="bg-leaf/10 text-leaf mt-5 rounded-xl p-4 font-bold"
        >
          {statusMessages[query.status]}
        </p>
      )}
      <div className="mt-6 grid gap-4">
        {locations.length === 0 && <Card>{de.admin.locations.empty}</Card>}
        {locations.map((location) => (
          <Card
            key={location.id}
            className="flex flex-wrap items-center justify-between gap-4"
          >
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-black">{location.name}</h2>
                <span className="bg-charcoal/8 rounded-full px-3 py-1 text-xs font-bold">
                  {location.archived_at
                    ? de.admin.locations.archived
                    : de.admin.locations.active}
                </span>
                {!location.accepts_orders && !location.archived_at && (
                  <span className="bg-ember/10 text-ember-dark rounded-full px-3 py-1 text-xs font-bold">
                    {de.admin.locations.paused}
                  </span>
                )}
              </div>
              <p className="text-charcoal/55 mt-1 text-sm">
                {location.address_line1}, {location.postal_code} {location.city}
              </p>
            </div>
            <Link
              href={`/admin/filialen/${location.id}`}
              className={buttonClassName({ variant: "secondary", size: "sm" })}
            >
              {de.admin.locations.editLink}
            </Link>
          </Card>
        ))}
      </div>
    </>
  );
}

export default function LocationsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  return (
    <main id="main-content">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-5xl">{de.admin.locations.title}</h1>
          <p className="text-charcoal/60 mt-2">
            {de.admin.locations.description}
          </p>
        </div>
        <Link href="/admin/filialen/neu" className={buttonClassName()}>
          {de.admin.locations.create}
        </Link>
      </div>
      <Suspense fallback={<Skeleton className="mt-6 h-72" />}>
        <LocationList searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
