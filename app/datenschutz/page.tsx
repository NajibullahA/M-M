import type { Metadata } from "next";

import { LegalPage } from "@/components/legal-page";
import { de } from "@/messages/de";

export const metadata: Metadata = {
  title: de.legal.datenschutz.title,
  description: de.legal.datenschutz.description,
  alternates: { canonical: "/datenschutz" },
};

export default function DatenschutzPage() {
  return <LegalPage {...de.legal.datenschutz} />;
}
