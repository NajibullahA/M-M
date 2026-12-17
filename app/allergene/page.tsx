import type { Metadata } from "next";

import { LegalPage } from "@/components/legal-page";
import { de } from "@/messages/de";
import { ALLERGEN_LEGEND } from "@/config/allergens";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: de.legal.allergene.title,
  description: de.legal.allergene.description,
  alternates: { canonical: "/allergene" },
};

export default function AllergenePage() {
  return (
    <LegalPage {...de.legal.allergene}>
      <section className="mt-10 rounded-3xl bg-white p-6 sm:p-8">
        <h2 className="font-display text-3xl">{de.legal.allergene.legend}</h2>
        <dl className="mt-5 grid gap-3 sm:grid-cols-2">
          {Object.entries(ALLERGEN_LEGEND).map(([code, label]) => (
            <div key={code} className="flex gap-3">
              <dt className="font-black">{code}</dt>
              <dd>{label}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 leading-7">
          {de.legal.allergene.contactPrefix}{" "}
          <a
            className="text-ember font-bold underline"
            href={siteConfig.phone.href}
          >
            {siteConfig.phone.display}
          </a>
        </p>
      </section>
    </LegalPage>
  );
}
