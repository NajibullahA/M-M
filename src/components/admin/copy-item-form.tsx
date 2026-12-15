"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { duplicateItemAction } from "@/actions/admin-items";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { de } from "@/messages/de";

export function CopyItemForm({
  sourceItemId,
  destinations,
}: {
  sourceItemId: string;
  destinations: Array<{
    id: string;
    name: string;
    categories: Array<{ id: string; name: string }>;
  }>;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <Card>
      <h2 className="font-display text-3xl">{de.admin.menu.copyItem.title}</h2>
      <form
        className="mt-4 flex flex-wrap gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          const [targetLocationId, targetCategoryId] = String(
            new FormData(event.currentTarget).get("destination") ?? "",
          ).split(":");
          startTransition(async () => {
            const result = await duplicateItemAction({
              sourceItemId,
              targetLocationId,
              targetCategoryId,
            });
            if (result.ok && result.id)
              router.push(
                `/admin/speisekarte/artikel/${result.id}?branch=${targetLocationId}`,
              );
            else setError(result.message ?? de.admin.menu.errors.failed);
          });
        }}
      >
        <label className="sr-only" htmlFor="copy-destination">
          {de.admin.menu.copyItem.destination}
        </label>
        <select
          id="copy-destination"
          name="destination"
          required
          className="border-charcoal/15 min-h-12 flex-1 rounded-xl border-2 bg-white px-3"
        >
          <option value="">{de.admin.menu.copyItem.destination}</option>
          {destinations.flatMap((location) =>
            location.categories.map((category) => (
              <option
                key={`${location.id}:${category.id}`}
                value={`${location.id}:${category.id}`}
              >
                {location.name} – {category.name}
              </option>
            )),
          )}
        </select>
        <Button type="submit" disabled={pending}>
          {de.admin.menu.copyItem.submit}
        </Button>
      </form>
      {error && (
        <p role="alert" className="text-ember-dark mt-3 text-sm font-bold">
          {error}
        </p>
      )}
    </Card>
  );
}
