import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { de } from "@/messages/de";
import type { ReactNode } from "react";

type LegalPageProps = {
  description: string;
  title: string;
  children?: ReactNode;
};

export function LegalPage({ children, description, title }: LegalPageProps) {
  return (
    <main id="main-content" className="flex-1 py-14 sm:py-20">
      <div className="site-container max-w-3xl">
        <Badge>{de.legal.templateLabel}</Badge>
        <h1 className="font-display mt-5 text-6xl leading-none sm:text-7xl">
          {title}
        </h1>
        <p className="text-charcoal/65 mt-4 max-w-xl text-lg leading-8">
          {description}
        </p>

        {children}
        <Card className="border-ember/35 mt-10 border-2 border-dashed bg-white/65 sm:p-8">
          <p className="text-ember-dark font-bold">{de.legal.todo}</p>
        </Card>
      </div>
    </main>
  );
}
