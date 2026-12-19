import Link from "next/link";

import { DeliveryContact } from "@/components/delivery-contact";
import { ArrowIcon, ClockIcon, PhoneIcon, PinIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getOpeningStatus } from "@/lib/opening-hours";
import { formatPhone, phoneHref } from "@/lib/phone";
import { de } from "@/messages/de";
import type { PublicLocation } from "@/types/menu";

function nextOpeningLabel(location: PublicLocation) {
  const { nextOpening } = getOpeningStatus(location.openingHours);
  if (!nextOpening) return null;

  const day =
    nextOpening.dayOffset === 0
      ? de.ordering.status.today
      : nextOpening.dayOffset === 1
        ? de.ordering.status.tomorrow
        : de.ordering.hours.days[nextOpening.weekday];
  return `${de.ordering.status.nextOpening} ${day}, ${nextOpening.time} ${de.ordering.hours.timeSuffix}`;
}

export function WeeklyHours({ location }: { location: PublicLocation }) {
  const weekdays = [1, 2, 3, 4, 5, 6, 0] as const;

  return (
    <div className="border-charcoal/10 border-t pt-5">
      <h4 className="flex items-center gap-2 text-sm font-black">
        <ClockIcon className="text-ember size-4" />
        {de.ordering.hours.title}
      </h4>
      <dl className="text-charcoal/65 mt-3 grid gap-1.5 text-xs">
        {weekdays.map((weekday) => {
          const day = de.ordering.hours.days[weekday];
          const ranges = location.openingHours.filter(
            (range) => range.weekday === weekday,
          );
          return (
            <div key={day} className="flex justify-between gap-4">
              <dt>{day}</dt>
              <dd className="text-charcoal/80 text-right font-bold">
                {ranges.length
                  ? ranges
                      .map(
                        (range) =>
                          `${range.open_time.slice(0, 5)}–${range.close_time.slice(0, 5)}`,
                      )
                      .join(", ")
                  : de.ordering.hours.closed}
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}

export function LocationCard({
  location,
  showHours = false,
}: {
  location: PublicLocation;
  showHours?: boolean;
}) {
  const opening = getOpeningStatus(location.openingHours);
  const canOrderNow = opening.isOpen && location.acceptsOrders;
  const statusLabel = !location.acceptsOrders
    ? de.ordering.status.paused
    : opening.isOpen
      ? de.ordering.status.open
      : de.ordering.status.closed;
  const statusClass = canOrderNow
    ? "bg-leaf text-white"
    : location.acceptsOrders
      ? "bg-charcoal text-cream"
      : "bg-sun text-charcoal";

  return (
    <Card className="flex h-full flex-col gap-5 p-6 sm:p-7">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-2xl leading-tight font-extrabold">
            {location.name}
          </h3>
          <address className="text-charcoal/65 mt-3 flex gap-2 text-sm leading-6 not-italic">
            <PinIcon className="text-ember mt-1 size-4 shrink-0" />
            <span>
              {location.addressLine1}
              {location.addressLine2 ? `, ${location.addressLine2}` : ""}
              <br />
              {location.postalCode} {location.city}
            </span>
          </address>
        </div>
        <span
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-black ${statusClass}`}
        >
          {statusLabel}
        </span>
      </div>

      {!opening.isOpen && location.acceptsOrders && (
        <p className="text-charcoal/60 text-sm font-bold">
          {nextOpeningLabel(location)}
        </p>
      )}

      <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-bold">
        {location.phone && (
          <a
            href={phoneHref(location.phone)}
            className="text-ember focus-visible:outline-ember inline-flex items-center gap-2 rounded-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            <PhoneIcon className="size-4" />
            {formatPhone(location.phone)}
          </a>
        )}
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            `${location.addressLine1}, ${location.postalCode} ${location.city}`,
          )}`}
          target="_blank"
          rel="noreferrer"
          className="text-ember focus-visible:outline-ember rounded-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          {de.home.location.route}
        </a>
      </div>

      <div className="flex flex-wrap gap-2">
        {location.halal && (
          <Badge className="bg-leaf text-white">
            {de.ordering.service.halal}
          </Badge>
        )}
        {location.pickupEnabled && <Badge>{de.ordering.service.pickup}</Badge>}
        {location.deliveryEnabled && (
          <Badge className="bg-orange/20">{de.ordering.service.delivery}</Badge>
        )}
      </div>

      {location.deliveryEnabled && (
        <DeliveryContact
          phone={location.phone}
          deliveryFeeCents={location.deliveryFeeCents}
        />
      )}

      {location.minOrderCents > 0 && (
        <p className="text-charcoal/65 text-sm font-bold">
          {de.ordering.service.minimumOrder.replace(
            "{amount}",
            new Intl.NumberFormat("de-DE", {
              style: "currency",
              currency: "EUR",
            }).format(location.minOrderCents / 100),
          )}
        </p>
      )}

      {showHours && <WeeklyHours location={location} />}

      <Link
        href={`/bestellen/auswaehlen/${location.slug}`}
        className={buttonClassName({ className: "mt-auto w-full" })}
      >
        {de.ordering.select.choose}
        <ArrowIcon className="size-5" />
      </Link>
    </Card>
  );
}

export function LocationCardsSkeleton({ count = 2 }: { count?: number }) {
  return (
    <div className="grid gap-5 md:grid-cols-2">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="bg-charcoal/8 h-72 animate-pulse rounded-[1.75rem]"
        />
      ))}
    </div>
  );
}
