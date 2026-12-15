import type { Metadata } from "next";

import { Card } from "@/components/ui/card";
import { de } from "@/messages/de";

export const metadata: Metadata = { title: de.admin.dashboard.title };

export default function AdminPage() {
  return (
    <main id="main-content">
      <h1 className="font-display text-5xl">{de.admin.dashboard.title}</h1>
      <Card className="mt-6">
        <p className="text-charcoal/65">{de.admin.dashboard.description}</p>
      </Card>
    </main>
  );
}
