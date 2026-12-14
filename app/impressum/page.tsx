import type { Metadata } from "next";

import { LegalPage } from "@/components/legal-page";
import { de } from "@/messages/de";

export const metadata: Metadata = {
  title: de.legal.impressum.title,
  description: de.legal.impressum.description,
  alternates: { canonical: "/impressum" },
};

export default function ImpressumPage() {
  return <LegalPage {...de.legal.impressum} />;
}
