import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import { PromoPoster } from "@/components/home/promo-poster";
import { ArrowIcon, ClockIcon, PhoneIcon, StarIcon } from "@/components/icons";
import { LocationCard } from "@/components/location-card";
import { MenuBrowser } from "@/components/menu/menu-browser";
import { MenuImage } from "@/components/menu/menu-image";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { getHomeFeatured } from "@/lib/data/home-featured";
import { getActiveLocations, getLocationMenu } from "@/lib/data/locations";
import { formatEuro } from "@/lib/money";
import { getOpeningStatus } from "@/lib/opening-hours";
import { formatPhone, phoneHref } from "@/lib/phone";
import { de } from "@/messages/de";

async function HomeContent() {
  const locations = await getActiveLocations();
  const primaryLocation = locations[0] ?? null;
  const menu = primaryLocation
    ? await getLocationMenu(primaryLocation.slug)
    : null;
  const featured = menu ? getHomeFeatured(menu) : null;
  const orderHref =
    locations.length === 1
      ? `/bestellen/auswaehlen/${locations[0].slug}`
      : "/bestellen";
  const opening = primaryLocation
    ? getOpeningStatus(primaryLocation.openingHours)
    : null;
  const canOrderNow = Boolean(
    opening?.isOpen && primaryLocation?.acceptsOrders,
  );

  return (
    <main id="main-content" className="overflow-hidden">
      <section className="bg-charcoal relative isolate min-h-[38rem] text-white sm:min-h-[42rem]">
        <picture>
          <source
            media="(max-width: 767px)"
            srcSet="/placeholders/hero-wide-mobile.svg"
            type="image/svg+xml"
          />
          <source
            media="(max-width: 1024px)"
            srcSet="/placeholders/hero-wide-ipad.svg"
            type="image/svg+xml"
          />
          <Image
            src="/placeholders/hero-wide.svg"
            alt=""
            aria-hidden="true"
            fill
            fetchPriority="high"
            sizes="100vw"
            className="-z-20 object-cover"
          />
        </picture>
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/85 via-black/55 to-black/20" />
        <div className="site-container flex min-h-[38rem] items-end py-12 sm:min-h-[42rem] sm:py-16 lg:py-20">
          <div className="max-w-3xl">
            <div className="flex flex-wrap gap-2">
              <Badge className="bg-cream text-charcoal">
                {de.home.hero.eyebrow}
              </Badge>
              {primaryLocation?.halal && (
                <Badge className="bg-leaf text-white">
                  {de.ordering.service.halal}
                </Badge>
              )}
            </div>
            <h1 className="mt-6 max-w-3xl text-5xl leading-[1.05] font-extrabold sm:text-6xl lg:text-7xl">
              {de.home.hero.title}
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-white/80">
              {de.home.hero.description}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href={orderHref}
                className={buttonClassName({ size: "lg" })}
              >
                {de.home.hero.cta}
                <ArrowIcon className="size-5" />
              </Link>
              <Link
                href={orderHref}
                className={buttonClassName({
                  variant: "secondary",
                  size: "lg",
                  className: "border-cream bg-cream text-charcoal",
                })}
              >
                {de.nav.menu}
              </Link>
            </div>
            {primaryLocation && (
              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm font-bold text-white/90">
                <span className="inline-flex items-center gap-2">
                  <span
                    className={`size-2.5 rounded-full ${canOrderNow ? "bg-orange" : "bg-white/55"}`}
                  />
                  {canOrderNow
                    ? de.ordering.status.open
                    : primaryLocation.acceptsOrders
                      ? de.ordering.status.closed
                      : de.ordering.status.paused}
                </span>
                <a
                  href="#standort"
                  className="inline-flex items-center gap-2 rounded-sm underline decoration-white/35 underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                >
                  <ClockIcon className="size-4" />
                  {de.ordering.hours.title}
                </a>
                {primaryLocation.phone && (
                  <a
                    href={phoneHref(primaryLocation.phone)}
                    className="inline-flex items-center gap-2 rounded-sm underline decoration-white/35 underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                  >
                    <PhoneIcon className="size-4" />
                    {formatPhone(primaryLocation.phone)}
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {primaryLocation && (
        <section className="border-charcoal/10 border-b bg-white">
          <div className="site-container grid gap-5 py-5 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-center">
            <p className="font-bold">
              {primaryLocation.pickupEnabled
                ? de.ordering.service.pickupAvailable
                : de.ordering.service.pickupUnavailable}
            </p>
            <p className="font-bold">
              {primaryLocation.deliveryEnabled
                ? de.ordering.service.deliveryFee.replace(
                    "{fee}",
                    formatEuro(primaryLocation.deliveryFeeCents),
                  )
                : de.ordering.service.deliveryUnavailable}
            </p>
            <p className="font-bold">
              {de.ordering.service.minimumOrder.replace(
                "{amount}",
                formatEuro(primaryLocation.minOrderCents),
              )}
            </p>
            <Link
              href="/lieferung"
              className="text-ember focus-visible:outline-ember w-fit font-bold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              {de.nav.deliveryInfo}
            </Link>
          </div>
        </section>
      )}

      {menu && featured && (
        <section className="py-16 md:py-24">
          <div className="site-container">
            {featured.showPromoPoster && (
              <PromoPoster poster={featured.promoPoster} />
            )}
            {featured.items.length > 0 && (
              <div className="mt-14">
                <div className="mb-7 flex items-end justify-between gap-5">
                  <div>
                    <p className="section-kicker">{de.home.featured.eyebrow}</p>
                    <h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">
                      {de.home.featured.title}
                    </h2>
                  </div>
                  <Link
                    href={orderHref}
                    className="text-ember hidden font-bold underline underline-offset-4 sm:block"
                  >
                    {de.home.featured.allItems}
                  </Link>
                </div>
                <MenuBrowser
                  categories={menu.categories}
                  locationId={menu.location.id}
                  featuredItems={featured.items}
                  mode="featured"
                />
              </div>
            )}
          </div>
        </section>
      )}

      {menu && menu.categories.length > 0 && (
        <section className="bg-white py-16 md:py-24">
          <div className="site-container">
            <p className="section-kicker">{de.home.categories.eyebrow}</p>
            <h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">
              {de.home.categories.title}
            </h2>
            <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
              {menu.categories.map((category) => (
                <Link
                  key={category.id}
                  href={`/bestellen/${menu.location.slug}#category-${category.id}`}
                  className="group focus-visible:outline-ember bg-cream overflow-hidden rounded-3xl shadow-sm transition hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-4"
                >
                  <MenuImage
                    imageUrl={category.imageUrl}
                    itemName={category.name}
                    sizes="(max-width: 767px) 50vw, (max-width: 1023px) 33vw, 18rem"
                    className="w-full"
                  />
                  <h3 className="p-4 text-base font-extrabold sm:text-lg">
                    {category.name}
                  </h3>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <section id="ueber-uns" className="bg-charcoal text-cream scroll-mt-32">
        <div className="site-container grid gap-10 py-16 md:grid-cols-[0.8fr_1.2fr] md:items-end md:py-24">
          <div>
            <p className="section-kicker !text-orange">
              {de.home.about.eyebrow}
            </p>
            <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">
              {de.home.about.title}
            </h2>
          </div>
          <div>
            <p className="text-cream/75 max-w-2xl text-lg leading-8">
              {de.home.about.body}
            </p>
            <ul
              className="mt-7 flex flex-wrap gap-3"
              aria-label={de.home.about.eyebrow}
            >
              {[
                de.home.about.quality,
                de.home.about.local,
                de.home.about.bold,
              ].map((item) => (
                <li
                  key={item}
                  className="border-cream/20 rounded-full border px-4 py-2 text-sm font-bold"
                >
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="standort" className="scroll-mt-28 py-16 md:py-24">
        <div className="site-container">
          <p className="section-kicker">{de.home.location.eyebrow}</p>
          <h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">
            {de.home.location.title}
          </h2>
          {locations.length ? (
            <div className="mt-8 grid gap-5 md:grid-cols-2">
              {locations.map((location) => (
                <LocationCard key={location.id} location={location} showHours />
              ))}
            </div>
          ) : (
            <p className="text-charcoal/60 mt-8 rounded-2xl bg-white p-8 text-center font-bold">
              {de.ordering.select.empty}
            </p>
          )}
        </div>
      </section>

      <section className="bg-ember py-16 text-white md:py-20">
        <div className="site-container grid gap-8 md:grid-cols-[0.55fr_1.45fr] md:items-center">
          <div>
            <p className="text-sm font-bold text-white/75">
              {de.home.review.eyebrow}
            </p>
            <div className="text-sun mt-3 flex gap-1" aria-hidden="true">
              {Array.from({ length: 5 }).map((_, index) => (
                <StarIcon key={index} className="size-6" />
              ))}
            </div>
            <p className="mt-2 font-bold">{siteConfig.rating.label}</p>
          </div>
          <blockquote className="text-3xl leading-tight font-extrabold sm:text-4xl">
            “{de.home.review.quote}”
            <footer className="mt-4 text-sm font-bold text-white/70">
              — {de.home.review.source}
            </footer>
          </blockquote>
        </div>
      </section>
    </main>
  );
}

function HomeFallback() {
  return (
    <main id="main-content" className="flex-1">
      <section className="bg-charcoal min-h-[38rem] sm:min-h-[42rem]">
        <div className="site-container flex min-h-[38rem] items-end py-12 sm:min-h-[42rem] sm:py-16">
          <div className="w-full max-w-3xl animate-pulse">
            <div className="bg-cream/20 h-7 w-48 rounded-full" />
            <div className="bg-cream/20 mt-6 h-28 max-w-2xl rounded-3xl" />
            <div className="bg-cream/20 mt-6 h-16 max-w-xl rounded-2xl" />
          </div>
        </div>
      </section>
    </main>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<HomeFallback />}>
      <HomeContent />
    </Suspense>
  );
}
