import type { Metadata } from "next";
import { Suspense } from "react";

import { WeeklyHours } from "@/components/location-card";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  getActiveLocations,
  getDeliveryZonePostalCodes,
} from "@/lib/data/locations";
import { formatEuro } from "@/lib/money";
import { formatPhone, phoneHref } from "@/lib/phone";
import { de } from "@/messages/de";

export const metadata: Metadata = {
  title: de.delivery.title,
  description: de.delivery.description,
  alternates: { canonical: "/lieferung" },
  openGraph: {
    title: de.delivery.title,
    description: de.delivery.description,
    url: "/lieferung",
  },
};

async function DeliveryContent() {
  const locations = await getActiveLocations();
  const locationsWithZones = await Promise.all(
    locations.map(async (location) => ({
      location,
      postalCodes: await getDeliveryZonePostalCodes(location.id),
    })),
  );

  return (
    <main id="main-content" className="flex-1 py-14 sm:py-20">
      <div className="site-container">
        <div className="max-w-2xl">
          <p className="section-kicker">{de.delivery.eyebrow}</p>
          <h1 className="mt-3 text-4xl font-extrabold sm:text-5xl">
            {de.delivery.title}
          </h1>
          <p className="text-charcoal/65 mt-4 text-lg leading-8">
            {de.delivery.description}
          </p>
        </div>

        {/* TODO: make this delivery information editable in the admin. */}
        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          {locationsWithZones.map(({ location, postalCodes }) => {
            const phone = location.phone ? formatPhone(location.phone) : "";
            return (
              <Card
                key={location.id}
                className="grid content-start gap-6 p-6 sm:p-8"
              >
                <div>
                  <p className="text-ember text-sm font-bold">
                    {de.delivery.branch}
                  </p>
                  <h2 className="mt-1 text-2xl font-extrabold">
                    {location.name}
                  </h2>
                  <p className="text-charcoal/65 mt-2">
                    {location.addressLine1}, {location.postalCode}{" "}
                    {location.city}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Badge
                    className={location.pickupEnabled ? "" : "bg-charcoal/8"}
                  >
                    {location.pickupEnabled
                      ? de.ordering.service.pickupAvailable
                      : de.ordering.service.pickupUnavailable}
                  </Badge>
                  <Badge
                    className={
                      location.deliveryEnabled
                        ? "bg-orange/20"
                        : "bg-charcoal/8"
                    }
                  >
                    {location.deliveryEnabled
                      ? de.ordering.service.delivery
                      : de.ordering.service.deliveryUnavailable}
                  </Badge>
                  {location.halal && (
                    <Badge className="bg-leaf text-white">
                      {de.ordering.service.halal}
                    </Badge>
                  )}
                </div>

                <dl className="grid gap-3 text-sm">
                  <div className="flex justify-between gap-5 border-b pb-3">
                    <dt>{de.ordering.cart.deliveryFee}</dt>
                    <dd className="font-bold">
                      {formatEuro(location.deliveryFeeCents)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-5 border-b pb-3">
                    <dt>
                      {de.ordering.service.minimumOrder.replace("{amount}", "")}
                    </dt>
                    <dd className="font-bold">
                      {formatEuro(location.minOrderCents)}
                    </dd>
                  </div>
                </dl>

                {location.deliveryEnabled && (
                  <div>
                    <h3 className="font-extrabold">{de.delivery.areaTitle}</h3>
                    <p className="text-charcoal/65 mt-2 leading-7">
                      {postalCodes.length > 0
                        ? de.delivery.zones.replace(
                            "{zones}",
                            postalCodes.join(", "),
                          )
                        : de.delivery.unrestricted.replace("{phone}", phone)}
                    </p>
                  </div>
                )}

                {location.halal && (
                  <p className="font-bold">{de.delivery.halalNote}</p>
                )}
                <WeeklyHours location={location} />
                {location.phone && (
                  <a
                    href={phoneHref(location.phone)}
                    className="text-ember focus-visible:outline-ember w-fit rounded-sm font-bold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
                  >
                    {de.delivery.call}: {phone}
                  </a>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    </main>
  );
}

export default function DeliveryPage() {
  return (
    <Suspense
      fallback={
        <main
          id="main-content"
          className="site-container flex-1 py-14 sm:py-20"
        >
          <div className="bg-charcoal/8 h-16 max-w-md animate-pulse rounded-2xl" />
          <div className="bg-charcoal/8 mt-10 h-96 animate-pulse rounded-3xl" />
        </main>
      }
    >
      <DeliveryContent />
    </Suspense>
  );
}
