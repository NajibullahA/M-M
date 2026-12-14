import type { Metadata } from "next";

import { LegalPage } from "@/components/legal-page";
import { de } from "@/messages/de";

export const metadata: Metadata = {
  title: de.legal.agb.title,
  description: de.legal.agb.description,
  alternates: { canonical: "/agb" },
};

export default function AgbPage() {
  return <LegalPage {...de.legal.agb} />;
}
