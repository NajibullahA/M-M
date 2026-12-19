import type { MetadataRoute } from "next";

import { siteConfig } from "@/config/site";
import { getActiveLocations } from "@/lib/data/locations";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const locations = await getActiveLocations();
  const paths = [
    "",
    "/bestellen",
    "/impressum",
    "/datenschutz",
    "/agb",
    "/allergene",
    "/lieferung",
  ];
  return [
    ...paths.map((path) => ({
      url: new URL(path || "/", siteConfig.url).toString(),
      changeFrequency: path.includes("bestellen")
        ? ("daily" as const)
        : ("monthly" as const),
      priority: path === "" ? 1 : 0.6,
    })),
    ...locations.map((location) => ({
      url: new URL(`/bestellen/${location.slug}`, siteConfig.url).toString(),
      changeFrequency: "daily" as const,
      priority: 0.9,
    })),
  ];
}
