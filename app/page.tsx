import Link from "next/link";

import {
  ArrowIcon,
  ClockIcon,
  PhoneIcon,
  PinIcon,
  StarIcon,
} from "@/components/icons";
import { HeroBurger } from "@/components/hero-burger";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { siteConfig } from "@/config/site";
import { de } from "@/messages/de";

const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  siteConfig.address.formatted,
)}`;

export default function Home() {
  return (
    <main id="main-content" className="overflow-hidden">
      <section className="border-charcoal/10 relative border-b">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_80%_20%,rgba(246,196,83,0.28),transparent_35%)]" />
        <div className="site-container grid items-center gap-8 py-12 md:grid-cols-[1.05fr_0.95fr] md:py-20 lg:py-24">
          <div className="max-w-2xl">
            <Badge>{de.home.hero.eyebrow}</Badge>
            <h1 className="font-display text-charcoal mt-6 max-w-3xl text-6xl leading-[0.88] tracking-[0.01em] sm:text-7xl lg:text-8xl">
              {de.home.hero.title}
            </h1>
            <p className="text-charcoal/70 mt-6 max-w-xl text-base leading-7 sm:text-lg sm:leading-8">
              {de.home.hero.description}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-5">
              <Link
                href="#standort"
                className={buttonClassName({ size: "lg" })}
              >
                {de.home.hero.cta}
                <ArrowIcon className="size-5" />
              </Link>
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

          <Card className="grid gap-0 overflow-hidden p-0 md:grid-cols-2">
            <div
              role="img"
              aria-label={de.home.location.mapLabel}
              className="bg-orange/15 relative min-h-72 overflow-hidden"
            >
              <div className="absolute inset-0 [background-image:linear-gradient(35deg,transparent_45%,var(--color-charcoal)_46%,var(--color-charcoal)_48%,transparent_49%),linear-gradient(-40deg,transparent_44%,var(--color-charcoal)_45%,var(--color-charcoal)_47%,transparent_48%)] [background-size:95px_80px] opacity-30" />
              <div className="absolute inset-0 grid place-items-center">
                <span className="bg-ember grid size-20 place-items-center rounded-full text-white shadow-[0_12px_30px_rgba(169,47,23,0.35)]">
                  <PinIcon className="size-9" />
                </span>
              </div>
              <span className="bg-cream text-charcoal absolute right-5 bottom-5 rounded-full px-4 py-2 text-xs font-black shadow-lg">
                {siteConfig.address.district}
              </span>
            </div>

            <div className="grid content-center gap-6 p-6 sm:p-9 lg:p-12">
              <div className="flex gap-4">
                <PinIcon className="text-ember mt-0.5 size-6 shrink-0" />
                <div>
                  <h3 className="font-bold">{de.home.location.addressLabel}</h3>
                  <address className="text-charcoal/65 mt-1 not-italic">
                    {siteConfig.address.formatted}
                  </address>
                </div>
              </div>
              <div className="flex gap-4">
                <PhoneIcon className="text-ember mt-0.5 size-6 shrink-0" />
                <div>
                  <h3 className="font-bold">{de.home.location.phoneLabel}</h3>
                  <a
                    href={siteConfig.phone.href}
                    className="text-charcoal/65 decoration-charcoal/25 hover:text-ember focus-visible:outline-ember mt-1 inline-block rounded-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
                  >
                    {siteConfig.phone.display}
                  </a>
                </div>
              </div>
              <div className="flex gap-4">
                <ClockIcon className="text-ember mt-0.5 size-6 shrink-0" />
                <div>
                  <h3 className="font-bold">{de.home.location.hoursLabel}</h3>
                  <p className="text-charcoal/65 mt-1">
                    {de.home.location.hoursPending}
                  </p>
                </div>
              </div>
              <a
                href={mapUrl}
                target="_blank"
                rel="noreferrer"
                className={buttonClassName({
                  variant: "secondary",
                  className: "mt-2 w-fit",
                })}
              >
                {de.home.location.route}
                <ArrowIcon className="size-5" />
              </a>
            </div>
          </Card>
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
