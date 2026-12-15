import { Suspense } from "react";

import { BranchForm } from "@/components/admin/branch-form";
import { Skeleton } from "@/components/ui/skeleton";
import { requireOwner } from "@/lib/admin/context";
import { getOwnerLocations } from "@/lib/admin/locations";
import { de } from "@/messages/de";

async function NewBranchForm() {
  await requireOwner();
  const locations = await getOwnerLocations();
  return (
    <BranchForm
      value={{
        name: "",
        slug: "",
        addressLine1: "",
        addressLine2: null,
        postalCode: "",
        city: "Dortmund",
        phone: null,
        email: null,
        halal: false,
        isActive: true,
        pickupEnabled: true,
        deliveryEnabled: false,
        deliveryFeeCents: 0,
        minOrderCents: 0,
        estimatedPrepMinutes: 20,
        paused: false,
        openingHours: [],
        postalCodes: [],
        copyFromLocationId: null,
      }}
      copyChoices={locations
        .filter((location) => !location.archived_at)
        .map(({ id, name }) => ({ id, name }))}
    />
  );
}

export default function NewBranchPage() {
  return (
    <main id="main-content">
      <h1 className="font-display mb-6 text-5xl">
        {de.admin.locations.create}
      </h1>
      <Suspense fallback={<Skeleton className="h-[60rem]" />}>
        <NewBranchForm />
      </Suspense>
    </main>
  );
}
