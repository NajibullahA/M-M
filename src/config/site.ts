export const siteConfig = {
  name: "M&M Burger",
  description:
    "Frisch zubereitete Burger in Dortmund-Mengede – kräftig im Geschmack und direkt aus der Nachbarschaft.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  address: {
    street: "Am Amtshaus 13",
    postalCode: "44359",
    city: "Dortmund",
    district: "Mengede",
    countryCode: "DE",
    formatted: "Am Amtshaus 13, 44359 Dortmund (Mengede)",
  },
  phone: {
    display: "0231 628 720 87",
    href: "tel:+4923162872087",
  },
  rating: {
    value: 4.8,
    reviewCount: 81,
    label: "4,8 von 5 Sternen bei 81 Google-Bewertungen",
  },
} as const;
