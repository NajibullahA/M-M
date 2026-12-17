"use client";

import { Button } from "@/components/ui/button";
import { de } from "@/messages/de";

export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="de">
      <body className="bg-cream text-charcoal flex min-h-screen items-center justify-center p-6 text-center">
        <main>
          <h1 className="font-display text-6xl">{de.errors.serverTitle}</h1>
          <p className="mt-4">{de.errors.serverBody}</p>
          <Button className="mt-8" onClick={reset}>
            {de.errors.retry}
          </Button>
        </main>
      </body>
    </html>
  );
}
