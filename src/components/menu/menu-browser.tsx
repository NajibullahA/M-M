"use client";

import { useEffect, useRef, useState } from "react";
import { z } from "zod";

import { calculateMenuItemPrice } from "@/actions/menu";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { addCartItem } from "@/lib/cart";
import { formatEuro } from "@/lib/money";
import { de } from "@/messages/de";
import type {
  MenuOptionGroup,
  PublicMenuCategory,
  PublicMenuItem,
} from "@/types/menu";

const selectionSchema = z.object({
  quantity: z.number().int().min(1).max(20),
  note: z.string().max(500),
  selections: z.record(z.string(), z.array(z.string().uuid())),
});

function selectionHint(group: MenuOptionGroup) {
  if (group.minSelect === 0) {
    return de.ordering.item.selectUpTo.replace(
      "{max}",
      String(group.maxSelect),
    );
  }
  if (group.minSelect === group.maxSelect) {
    return de.ordering.item.selectExact.replace(
      "{count}",
      String(group.minSelect),
    );
  }
  return de.ordering.item.selectRange
    .replace("{min}", String(group.minSelect))
    .replace("{max}", String(group.maxSelect));
}

function ItemImage({ item }: { item: PublicMenuItem }) {
  if (!item.imageUrl) {
    return (
      <div className="bg-orange/12 font-display text-ember/35 grid h-40 place-items-center text-5xl">
        M&M
      </div>
    );
  }

  return (
    // Supabase Storage hosts are configured per project; native lazy loading avoids a broad host allow-list.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={item.imageUrl}
      alt=""
      loading="lazy"
      decoding="async"
      className="h-40 w-full object-cover"
    />
  );
}

export function MenuBrowser({
  categories,
  locationId,
  canOrder,
}: {
  categories: PublicMenuCategory[];
  locationId: string;
  canOrder: boolean;
}) {
  const [activeItem, setActiveItem] = useState<PublicMenuItem | null>(null);
  const [selections, setSelections] = useState<Record<string, string[]>>({});
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState("");
  const [invalidGroups, setInvalidGroups] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [livePrice, setLivePrice] = useState<{
    key: string;
    totalCents: number;
  } | null>(null);
  const priceRequest = useRef(0);
  const priceKey = activeItem
    ? `${activeItem.id}:${quantity}:${JSON.stringify(selections)}`
    : "";
  const livePriceCents =
    livePrice?.key === priceKey ? livePrice.totalCents : null;

  useEffect(() => {
    if (!activeItem || !activeItem.isAvailable) {
      return;
    }

    const requestId = ++priceRequest.current;
    const requestKey = priceKey;
    void calculateMenuItemPrice({
      locationId,
      itemId: activeItem.id,
      quantity,
      selections,
    }).then((result) => {
      if (requestId !== priceRequest.current) return;
      setLivePrice(
        result.ok ? { key: requestKey, totalCents: result.totalCents } : null,
      );
    });
  }, [activeItem, locationId, priceKey, quantity, selections]);

  function openItem(item: PublicMenuItem) {
    setActiveItem(item);
    setSelections({});
    setQuantity(1);
    setNote("");
    setInvalidGroups([]);
    setMessage(null);
    setLivePrice(null);
  }

  function toggleOption(group: MenuOptionGroup, optionId: string) {
    const current = selections[group.id] ?? [];
    const selected = current.includes(optionId);
    const next = selected
      ? current.filter((id) => id !== optionId)
      : group.maxSelect === 1
        ? [optionId]
        : current.length < group.maxSelect
          ? [...current, optionId]
          : current;
    setSelections((value) => ({ ...value, [group.id]: next }));
    setInvalidGroups((groups) => groups.filter((id) => id !== group.id));
  }

  async function addToCart() {
    if (!activeItem) return;
    const parsed = selectionSchema.safeParse({ quantity, note, selections });
    const invalid = activeItem.optionGroups
      .filter((group) => {
        const count = selections[group.id]?.length ?? 0;
        return count < group.minSelect || count > group.maxSelect;
      })
      .map((group) => group.id);

    if (!parsed.success || invalid.length > 0) {
      setInvalidGroups(invalid);
      setMessage(de.ordering.item.selectionError);
      return;
    }

    const price = await calculateMenuItemPrice({
      locationId,
      itemId: activeItem.id,
      quantity,
      selections,
    });
    if (!price.ok) {
      setMessage(
        price.reason === "unavailable"
          ? de.ordering.item.unavailable
          : de.ordering.item.selectionError,
      );
      return;
    }

    // Checkout will re-price again; this value is only the latest server estimate.
    addCartItem({
      id: crypto.randomUUID(),
      locationId,
      itemId: activeItem.id,
      name: activeItem.name,
      quantity,
      optionIds: Object.values(selections).flat(),
      note,
      priceEstimateCents: price.totalCents,
    });
    setMessage(de.ordering.item.addedToCart);
  }

  return (
    <>
      <nav
        aria-label={de.ordering.menu.eyebrow}
        className="border-charcoal/10 bg-cream/95 sticky top-[6.6rem] z-20 -mx-4 overflow-x-auto border-y px-4 py-3 backdrop-blur-md md:top-[4.5rem] md:mx-0 md:rounded-2xl md:border"
      >
        <div className="flex w-max gap-2">
          {categories.map((category) => (
            <a
              key={category.id}
              href={`#category-${category.id}`}
              className="hover:bg-sun focus-visible:outline-ember rounded-full bg-white px-4 py-2 text-sm font-bold shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              {category.name}
            </a>
          ))}
        </div>
      </nav>

      <div className="mt-10 grid gap-14">
        {categories.map((category) => (
          <section
            key={category.id}
            id={`category-${category.id}`}
            className="scroll-mt-44 md:scroll-mt-32"
          >
            <h2 className="font-display text-4xl sm:text-5xl">
              {category.name}
            </h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {category.items.map((item) => (
                <Card
                  key={item.id}
                  className={`overflow-hidden p-0 ${item.isAvailable ? "" : "opacity-65"}`}
                >
                  <ItemImage item={item} />
                  <div className="grid gap-3 p-5">
                    <div className="flex items-start justify-between gap-4">
                      <h3 className="text-lg font-black">{item.name}</h3>
                      <span className="text-ember shrink-0 font-black">
                        {formatEuro(item.priceCents)}
                      </span>
                    </div>
                    {item.description && (
                      <p className="text-charcoal/60 line-clamp-3 text-sm leading-6">
                        {item.description}
                      </p>
                    )}
                    {item.allergens.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {item.allergens.map((allergen) => (
                          <Badge
                            key={allergen}
                            className="bg-charcoal/8 normal-case"
                          >
                            {allergen}
                          </Badge>
                        ))}
                      </div>
                    )}
                    {!item.isAvailable && (
                      <p className="text-ember-dark text-sm font-bold">
                        {de.ordering.menu.unavailable}
                      </p>
                    )}
                    <Button
                      variant="secondary"
                      className="mt-1 w-full"
                      onClick={() => openItem(item)}
                    >
                      {de.ordering.menu.openItem}
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </section>
        ))}
      </div>

      {activeItem && (
        <Dialog
          open
          title={activeItem.name}
          description={activeItem.description ?? undefined}
          closeLabel={de.ordering.item.close}
          onClose={() => setActiveItem(null)}
        >
          <div className="grid max-h-[60vh] gap-6 overflow-y-auto pr-1">
            {activeItem.optionGroups.map((group) => (
              <fieldset key={group.id} className="grid gap-3">
                <legend className="w-full">
                  <span className="flex items-center justify-between gap-4 font-black">
                    {group.name}
                    <Badge
                      className={group.minSelect > 0 ? "" : "bg-charcoal/8"}
                    >
                      {group.minSelect > 0
                        ? de.ordering.item.required
                        : de.ordering.item.optional}
                    </Badge>
                  </span>
                  <span className="text-charcoal/55 mt-1 block text-sm">
                    {selectionHint(group)}
                  </span>
                </legend>
                {group.options.map((option) => (
                  <label
                    key={option.id}
                    className="border-charcoal/10 has-checked:border-ember has-checked:bg-ember/5 flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 has-disabled:cursor-not-allowed has-disabled:opacity-45"
                  >
                    <input
                      type={group.maxSelect === 1 ? "radio" : "checkbox"}
                      name={`group-${group.id}`}
                      checked={(selections[group.id] ?? []).includes(option.id)}
                      disabled={!option.isAvailable}
                      onChange={() => toggleOption(group, option.id)}
                      className="accent-ember size-4"
                    />
                    <span className="flex-1 text-sm font-bold">
                      {option.name}
                    </span>
                    {option.priceDeltaCents > 0 && (
                      <span className="text-charcoal/60 text-sm">
                        +{formatEuro(option.priceDeltaCents)}
                      </span>
                    )}
                  </label>
                ))}
                {invalidGroups.includes(group.id) && (
                  <p role="alert" className="text-ember-dark text-sm font-bold">
                    {de.ordering.item.selectionError}
                  </p>
                )}
              </fieldset>
            ))}

            <div>
              <label htmlFor="item-note" className="text-sm font-bold">
                {de.ordering.item.note}
              </label>
              <textarea
                id="item-note"
                value={note}
                maxLength={500}
                onChange={(event) => setNote(event.target.value)}
                placeholder={de.ordering.item.notePlaceholder}
                className="border-charcoal/15 focus:border-ember focus:ring-ember/15 mt-2 min-h-24 w-full rounded-xl border-2 bg-white p-3 outline-none focus:ring-4"
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-bold">
                {de.ordering.item.quantity}
              </span>
              <div className="flex items-center gap-3">
                <Button
                  variant="secondary"
                  size="sm"
                  aria-label={de.ordering.item.decrease}
                  disabled={quantity <= 1}
                  onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                >
                  −
                </Button>
                <output className="min-w-6 text-center font-black">
                  {quantity}
                </output>
                <Button
                  variant="secondary"
                  size="sm"
                  aria-label={de.ordering.item.increase}
                  disabled={quantity >= 20}
                  onClick={() =>
                    setQuantity((value) => Math.min(20, value + 1))
                  }
                >
                  +
                </Button>
              </div>
            </div>

            {message && (
              <p role="status" className="text-ember-dark text-sm font-bold">
                {message}
              </p>
            )}
            {!activeItem.isAvailable && (
              <p className="text-ember-dark text-sm font-bold">
                {de.ordering.item.unavailable}
              </p>
            )}
            <Button
              size="lg"
              disabled={
                !canOrder || !activeItem.isAvailable || livePriceCents === null
              }
              onClick={addToCart}
              className="w-full"
            >
              {de.ordering.item.addToCart} ·{" "}
              {livePriceCents === null
                ? de.ordering.item.calculating
                : formatEuro(livePriceCents)}
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}
