import type { Metadata } from "next";

import { LegalPage } from "@/components/legal-page";
import { de } from "@/messages/de";

export const metadata: Metadata = {
  title: de.legal.datenschutz.title,
  description: de.legal.datenschutz.description,
  alternates: { canonical: "/datenschutz" },
};

export default function DatenschutzPage() {
  return (
    <LegalPage {...de.legal.datenschutz}>
      <section className="mt-10 rounded-3xl bg-white p-6 sm:p-8">
        <h2 className="font-display text-3xl">
          {de.legal.datenschutz.storageTitle}
        </h2>
        <p className="text-charcoal/70 mt-3 leading-7">
          {de.legal.datenschutz.storageIntro}
        </p>
        <ul className="mt-5 list-disc space-y-3 pl-5 leading-7">
          {de.legal.datenschutz.storageEntries.map((entry) => (
            <li key={entry}>{entry}</li>
          ))}
        </ul>
      </section>
    </LegalPage>
  );
}
