import Link from "next/link";
import { Suspense } from "react";

import { ArrowIcon, StarIcon } from "@/components/icons";
import { HeroBurger } from "@/components/hero-burger";
import {
  LocationCard,
  LocationCardsSkeleton,
} from "@/components/location-card";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { getActiveLocations } from "@/lib/data/locations";
import { de } from "@/messages/de";

async function OrderCta() {
  const locations = await getActiveLocations();
  const href =
    locations.length === 1
      ? `/bestellen/auswaehlen/${locations[0].slug}`
      : "/bestellen";

  return (
    <Link href={href} className={buttonClassName({ size: "lg" })}>
      {de.home.hero.cta}
      <ArrowIcon className="size-5" />
    </Link>
  );
}

async function HeroBadges() {
  const locations = await getActiveLocations();
  return (
    <div className="flex flex-wrap gap-2">
      <Badge>{de.home.hero.eyebrow}</Badge>
      {locations.some((location) => location.halal) && (
        <Badge className="bg-leaf text-white">
          {de.ordering.service.halal}
        </Badge>
      )}
    </div>
  );
}

async function HomeLocations() {
  const locations = await getActiveLocations();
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
        <LocationCard key={location.id} location={location} showHours />
      ))}
    </div>
  );
}

export default function Home() {
  return (
    <main id="main-content" className="overflow-hidden">
      <section className="border-charcoal/10 relative border-b">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_80%_20%,rgba(246,196,83,0.28),transparent_35%)]" />
        <div className="site-container grid items-center gap-8 py-12 md:grid-cols-[1.05fr_0.95fr] md:py-20 lg:py-24">
          <div className="max-w-2xl">
            <Suspense fallback={<Badge>{de.home.hero.eyebrow}</Badge>}>
              <HeroBadges />
            </Suspense>
            <h1 className="font-display text-charcoal mt-6 max-w-3xl text-6xl leading-[0.88] tracking-[0.01em] sm:text-7xl lg:text-8xl">
              {de.home.hero.title}
            </h1>
            <p className="text-charcoal/70 mt-6 max-w-xl text-base leading-7 sm:text-lg sm:leading-8">
              {de.home.hero.description}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-5">
              <Suspense
                fallback={
                  <Link
                    href="/bestellen"
                    className={buttonClassName({ size: "lg" })}
                  >
                    {de.home.hero.cta}
                    <ArrowIcon className="size-5" />
                  </Link>
                }
              >
                <OrderCta />
              </Suspense>
              <span className="text-charcoal/55 text-sm font-bold">
                {de.home.hero.note}
              </span>
            </div>
          </div>

          <div className="relative -mx-4 md:mx-0">
            <HeroBurger label={de.home.hero.artworkLabel} />
          </div>
        </div>
      </section>

      <section id="ueber-uns" className="bg-charcoal text-cream scroll-mt-32">
        <div className="site-container grid gap-10 py-16 md:grid-cols-[0.8fr_1.2fr] md:items-end md:py-24">
          <div>
            <p className="section-kicker !text-orange">
              {de.home.about.eyebrow}
            </p>
            <h2 className="font-display mt-4 text-5xl leading-[0.95] sm:text-6xl">
              {de.home.about.title}
            </h2>
          </div>
          <div>
            <p className="text-cream/75 max-w-2xl text-lg leading-8">
              {de.home.about.body}
            </p>
            <ul
              className="mt-8 flex flex-wrap gap-3"
              aria-label={de.home.about.eyebrow}
            >
              {[
                de.home.about.quality,
                de.home.about.local,
                de.home.about.bold,
              ].map((item) => (
                <li
                  key={item}
                  className="border-cream/20 text-cream rounded-full border px-4 py-2 text-sm font-bold"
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
          <div className="mb-9 max-w-xl">
            <p className="section-kicker">{de.home.location.eyebrow}</p>
            <h2 className="font-display mt-3 text-5xl leading-none sm:text-6xl">
              {de.home.location.title}
            </h2>
          </div>

          <Suspense fallback={<LocationCardsSkeleton />}>
            <HomeLocations />
          </Suspense>
        </div>
      </section>

      <section className="bg-ember py-16 text-white md:py-20">
        <div className="site-container grid gap-8 md:grid-cols-[0.55fr_1.45fr] md:items-center">
          <div>
            <p className="text-xs font-black tracking-[0.16em] text-white/70 uppercase">
              {de.home.review.eyebrow}
            </p>
            <div className="text-sun mt-3 flex gap-1" aria-hidden="true">
              {Array.from({ length: 5 }).map((_, index) => (
                <StarIcon key={index} className="size-6" />
              ))}
            </div>
            <p className="mt-2 font-bold">{siteConfig.rating.label}</p>
          </div>
          <blockquote className="font-display text-4xl leading-tight sm:text-5xl">
            “{de.home.review.quote}”
            <footer className="mt-4 font-sans text-sm font-bold text-white/65">
              — {de.home.review.source}
            </footer>
          </blockquote>
        </div>
      </section>
    </main>
  );
}
