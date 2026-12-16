import type { Metadata } from "next";
import { Bebas_Neue, Manrope } from "next/font/google";
import { Suspense } from "react";

import { Footer } from "@/components/footer";
import { AuthenticatedHeader, Header } from "@/components/header";
import { MobileCartBar } from "@/components/mobile-cart-bar";
import { siteConfig } from "@/config/site";
import { getActiveLocations } from "@/lib/data/locations";
import { de } from "@/messages/de";

import "./globals.css";

const bodyFont = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

const headingFont = Bebas_Neue({
  variable: "--font-bebas",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const locations = await getActiveLocations();
  const isHalal = locations.some((location) => location.halal);
  const description = isHalal
    ? de.metadata.description
    : de.metadata.descriptionNonHalal;

  return {
    metadataBase: new URL(siteConfig.url),
    title: {
      default: de.metadata.title,
      template: `%s | ${siteConfig.name}`,
    },
    description,
    applicationName: siteConfig.name,
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      locale: "de_DE",
      url: "/",
      siteName: siteConfig.name,
      title: de.metadata.title,
      description,
    },
    twitter: {
      card: "summary_large_image",
      title: de.metadata.title,
      description,
    },
  };
}

async function RestaurantStructuredData() {
  const locations = await getActiveLocations();
  const isHalal = locations.some((location) => location.halal);
  const restaurantJsonLd = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: siteConfig.name,
    description: isHalal ? de.metadata.description : siteConfig.description,
    url: siteConfig.url,
    telephone: siteConfig.phone.display,
    servesCuisine: "Burger",
    ...(isHalal && { suitableForDiet: "https://schema.org/HalalDiet" }),
    address: {
      "@type": "PostalAddress",
      streetAddress: siteConfig.address.street,
      postalCode: siteConfig.address.postalCode,
      addressLocality: siteConfig.address.city,
      addressCountry: siteConfig.address.countryCode,
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: siteConfig.rating.value,
      reviewCount: siteConfig.rating.reviewCount,
      bestRating: 5,
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(restaurantJsonLd).replace(/</g, "\\u003c"),
      }}
    />
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="de"
      data-scroll-behavior="smooth"
      className={`${bodyFont.variable} ${headingFont.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <a
          href="#main-content"
          className="bg-charcoal text-cream focus:outline-ember fixed top-3 left-3 z-[100] -translate-y-24 rounded-full px-5 py-3 font-bold transition focus:translate-y-0 focus:outline-2 focus:outline-offset-2"
        >
          {de.accessibility.skipToContent}
        </a>
        <Suspense fallback={null}>
          <RestaurantStructuredData />
        </Suspense>
        <Suspense fallback={<Header />}>
          <AuthenticatedHeader />
        </Suspense>
        <Suspense fallback={null}>
          <MobileCartBar />
        </Suspense>
        {children}
        <Footer />
      </body>
    </html>
  );
}
