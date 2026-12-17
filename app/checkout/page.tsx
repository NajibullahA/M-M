import type { Metadata } from "next";
import { Suspense } from "react";

import { CheckoutForm } from "@/components/checkout-form";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { getActiveLocations } from "@/lib/data/locations";
import { getPickupSlots } from "@/lib/pickup-slots";
import { de } from "@/messages/de";
import { formatPhone } from "@/lib/phone";

export const metadata: Metadata = {
  title: de.ordering.checkout.title,
  robots: { index: false, follow: false },
};

async function CheckoutContent() {
  const [locations, currentUser] = await Promise.all([
    getActiveLocations(),
    getCurrentUser(),
  ]);
  return (
    <CheckoutForm
      locations={locations.map((location) => ({
        id: location.id,
        deliveryEnabled: location.deliveryEnabled,
        pickupEnabled: location.pickupEnabled,
        phone: location.phone,
        slots: getPickupSlots(location.openingHours),
      }))}
      user={
        currentUser
          ? {
              name: currentUser.profile.full_name ?? "",
              email: currentUser.user.email ?? "",
              phone: currentUser.profile.phone
                ? formatPhone(currentUser.profile.phone)
                : "",
            }
          : null
      }
    />
  );
}

export default function CheckoutPage() {
  return (
    <main id="main-content" className="site-container flex-1 py-12 sm:py-16">
      <h1 className="font-display text-6xl">{de.ordering.checkout.title}</h1>
      <p className="text-charcoal/60 mt-3 mb-8">
        {de.ordering.checkout.description}
      </p>
      <Suspense fallback={<Skeleton className="h-[48rem]" />}>
        <CheckoutContent />
      </Suspense>
    </main>
  );
}
