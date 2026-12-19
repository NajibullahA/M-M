import Link from "next/link";
import { Suspense } from "react";

import { Logo } from "@/components/logo";
import { Badge } from "@/components/ui/badge";
import { siteConfig } from "@/config/site";
import { getActiveLocations } from "@/lib/data/locations";
import { de } from "@/messages/de";
import { CookieSettingsButton } from "@/components/cookie-consent";

const legalLinks = [
  { href: "/lieferung", label: de.links.delivery },
  { href: "/impressum", label: de.links.impressum },
  { href: "/datenschutz", label: de.links.datenschutz },
  { href: "/agb", label: de.links.agb },
  { href: "/allergene", label: de.links.allergene },
];

async function FooterHalalBadge() {
  const locations = await getActiveLocations();
  if (!locations.some((location) => location.halal)) return null;
  return (
    <Badge className="bg-leaf mt-5 text-white">
      {de.ordering.service.halal}
    </Badge>
  );
}

export function Footer() {
  return (
    <footer className="bg-charcoal text-cream">
      <div className="site-container grid gap-10 py-12 md:grid-cols-3 md:py-16">
        <div>
          <Logo inverse />
          <Suspense fallback={null}>
            <FooterHalalBadge />
          </Suspense>
          <p className="text-cream/65 mt-5 max-w-xs text-sm leading-6">
            {de.footer.tagline}
          </p>
        </div>

        <div>
          <h2 className="font-display text-orange text-xl">
            {de.footer.contact}
          </h2>
          <address className="text-cream/75 mt-4 grid gap-2 text-sm leading-6 not-italic">
            <span>{siteConfig.address.formatted}</span>
            <a
              className="decoration-cream/30 focus-visible:outline-orange w-fit rounded-sm underline underline-offset-4 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4"
              href={siteConfig.phone.href}
            >
              {siteConfig.phone.display}
            </a>
          </address>
        </div>

        <div>
          <h2 className="font-display text-orange text-xl">
            {de.footer.legal}
          </h2>
          <nav aria-label={de.footer.legal} className="mt-4 grid gap-2 text-sm">
            {legalLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-cream/75 focus-visible:outline-orange w-fit rounded-sm underline-offset-4 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
              >
                {link.label}
              </Link>
            ))}
            <CookieSettingsButton />
          </nav>
        </div>
      </div>

      <div className="border-cream/10 border-t">
        <div className="site-container text-cream/50 py-5 text-xs">
          © {siteConfig.name}. {de.footer.copyright}
        </div>
      </div>
    </footer>
  );
}
