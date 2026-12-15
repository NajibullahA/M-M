import type { Metadata } from "next";
import { Suspense } from "react";

import { StaffManager } from "@/components/admin/staff-manager";
import { Skeleton } from "@/components/ui/skeleton";
import { getAccessibleAdminLocations, requireOwner } from "@/lib/admin/context";
import { getManagers } from "@/lib/admin/staff";
import { de } from "@/messages/de";

export const metadata: Metadata = { title: de.admin.staff.title };

async function StaffContent() {
  const owner = await requireOwner();
  const [locations, managers] = await Promise.all([
    getAccessibleAdminLocations(owner),
    getManagers(),
  ]);
  return <StaffManager locations={locations} managers={managers} />;
}

export default function StaffPage() {
  return (
    <main id="main-content">
      <h1 className="font-display text-5xl">{de.admin.staff.title}</h1>
      <p className="text-charcoal/60 mt-2">{de.admin.staff.description}</p>
      <Suspense fallback={<Skeleton className="mt-6 h-96" />}>
        <StaffContent />
      </Suspense>
    </main>
  );
}
