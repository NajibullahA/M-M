import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { Metadata } from "next";

import { MenuBrowser } from "@/components/menu/menu-browser";
import { DeliveryContact } from "@/components/delivery-contact";
import { Badge } from "@/components/ui/badge";
import { getLocationMenu } from "@/lib/data/locations";
import { getHomeFeatured } from "@/lib/data/home-featured";
import { formatEuro } from "@/lib/money";
import { getOpeningStatus } from "@/lib/opening-hours";
import { de } from "@/messages/de";
import { siteConfig } from "@/config/site";

type MenuPageProps = { params: Promise<{ "location-slug": string }> };

export async function generateMetadata({
  params,
}: MenuPageProps): Promise<Metadata> {
  const slug = (await params)["location-slug"];
  const menu = await getLocationMenu(slug);
  if (!menu) return {};
  const description = (
    menu.location.halal
      ? de.metadata.branchDescriptionHalal
      : de.metadata.branchDescription
  )
    .replace("{name}", menu.location.name)
    .replace("{city}", menu.location.city);
  return {
    title: menu.location.name,
    description,
    alternates: { canonical: `/bestellen/${slug}` },
    openGraph: {
      type: "website",
      locale: "de_DE",
      title: menu.location.name,
      description,
      url: `/bestellen/${slug}`,
    },
  };
}

function nextOpeningText(
  nextOpening: ReturnType<typeof getOpeningStatus>["nextOpening"],
) {
  if (!nextOpening) return null;
  const day =
    nextOpening.dayOffset === 0
      ? de.ordering.status.today
      : nextOpening.dayOffset === 1
        ? de.ordering.status.tomorrow
        : de.ordering.hours.days[nextOpening.weekday];
  return `${de.ordering.status.nextOpening} ${day}, ${nextOpening.time} ${de.ordering.hours.timeSuffix}`;
}

function MenuSkeleton() {
  return (
    <div className="site-container py-12">
      <div className="bg-charcoal/8 h-28 max-w-xl animate-pulse rounded-3xl" />
      <div className="bg-charcoal/8 mt-10 h-14 animate-pulse rounded-2xl" />
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="bg-charcoal/8 h-80 animate-pulse rounded-3xl"
          />
        ))}
      </div>
    </div>
  );
}

async function MenuContent({
  params,
}: {
  params: Promise<{ "location-slug": string }>;
}) {
  const slug = (await params)["location-slug"];
  const menu = await getLocationMenu(slug);
  if (!menu) notFound();
  const featured = getHomeFeatured(menu);

  const opening = getOpeningStatus(menu.location.openingHours);
  const canOrder = opening.isOpen && menu.location.acceptsOrders;
  const itemCount = menu.categories.reduce(
    (total, category) => total + category.items.length,
    0,
  );
  const restaurantJsonLd = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: menu.location.name,
    url: new URL(`/bestellen/${menu.location.slug}`, siteConfig.url).toString(),
    telephone: menu.location.phone,
    servesCuisine: "Burger",
    ...(menu.location.halal && {
      suitableForDiet: "https://schema.org/HalalDiet",
    }),
    address: {
      "@type": "PostalAddress",
      streetAddress: menu.location.addressLine1,
      postalCode: menu.location.postalCode,
      addressLocality: menu.location.city,
      addressCountry: "DE",
    },
  };

  return (
    <main id="main-content" className="flex-1 pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(restaurantJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <section className="border-charcoal/10 border-b bg-white py-9 sm:py-12">
        <div className="site-container">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div>
              <div className="flex flex-wrap gap-2">
                <Badge>{de.ordering.menu.eyebrow}</Badge>
                {menu.location.halal && (
                  <Badge className="bg-leaf text-white">
                    {de.ordering.service.halal}
                  </Badge>
                )}
                {menu.location.deliveryEnabled && (
                  <Badge className="bg-orange/20">
                    {de.ordering.service.delivery}
                  </Badge>
                )}
              </div>
              <h1 className="mt-4 text-4xl font-extrabold sm:text-5xl">
                {menu.location.name}
              </h1>
              <p className="text-charcoal/60 mt-3 text-sm">
                {menu.location.addressLine1}, {menu.location.postalCode}{" "}
                {menu.location.city}
              </p>
              {menu.location.deliveryEnabled && (
                <div className="mt-4">
                  <DeliveryContact
                    phone={menu.location.phone}
                    deliveryFeeCents={menu.location.deliveryFeeCents}
                  />
                </div>
              )}
              <p className="text-charcoal/60 mt-3 text-xs font-bold">
                {de.ordering.service.pricesIncludeTax}
                {menu.location.minOrderCents > 0 && (
                  <>
                    {" "}
                    {de.ordering.service.minimumOrder.replace(
                      "{amount}",
                      formatEuro(menu.location.minOrderCents),
                    )}
                  </>
                )}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/lieferung"
                className="text-ember focus-visible:outline-ember rounded-sm px-1 py-2 text-sm font-bold underline underline-offset-4 focus-visible:outline-2"
              >
                {de.nav.deliveryInfo}
              </Link>
              <Link
                href="/bestellen?wechseln=1"
                className="border-charcoal hover:bg-charcoal hover:text-cream focus-visible:outline-ember rounded-full border-2 px-4 py-2 text-sm font-black transition focus-visible:outline-2 focus-visible:outline-offset-4"
              >
                {de.ordering.menu.changeLocation}
              </Link>
            </div>
          </div>

          {!canOrder && (
            <div className="bg-sun/35 text-charcoal mt-7 rounded-2xl px-5 py-4 font-bold">
              <p>
                {!menu.location.acceptsOrders
                  ? de.ordering.menu.pausedBanner
                  : de.ordering.menu.closedBanner}
              </p>
              {menu.location.acceptsOrders && opening.nextOpening && (
                <p className="mt-1 text-sm font-medium">
                  {nextOpeningText(opening.nextOpening)}
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      <div className="site-container py-8">
        {itemCount === 0 ? (
          <div className="rounded-3xl bg-white p-10 text-center">
            <p className="font-display text-charcoal/60 text-4xl">
              {de.ordering.menu.empty}
            </p>
          </div>
        ) : (
          <MenuBrowser
            categories={menu.categories}
            locationId={menu.location.id}
            featuredItems={featured.items}
          />
        )}
      </div>
    </main>
  );
}

export default function LocationMenuPage({ params }: MenuPageProps) {
  return (
    <Suspense fallback={<MenuSkeleton />}>
      <MenuContent params={params} />
    </Suspense>
  );
}
