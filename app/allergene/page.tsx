import type { Metadata } from "next";

import { LegalPage } from "@/components/legal-page";
import { de } from "@/messages/de";

export const metadata: Metadata = {
  title: de.legal.allergene.title,
  description: de.legal.allergene.description,
  alternates: { canonical: "/allergene" },
};

export default function AllergenePage() {
  return <LegalPage {...de.legal.allergene} />;
}
