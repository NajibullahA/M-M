"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { z } from "zod";

import { calculateMenuItemPrice } from "@/actions/menu";
import { CartAddedToast } from "@/components/cart-added-toast";
import { MenuImage } from "@/components/menu/menu-image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { ALLERGEN_LEGEND, type AllergenCode } from "@/config/allergens";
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

function itemLabel(item: PublicMenuItem) {
  return item.itemNumber ? `${item.itemNumber} · ${item.name}` : item.name;
}

function visibleGroups(
  item: PublicMenuItem,
  selections: Record<string, string[]>,
) {
  const selectedIds = new Set(Object.values(selections).flat());
  return item.optionGroups.filter(
    (group) =>
      group.requiredIfOptionId === null ||
      selectedIds.has(group.requiredIfOptionId),
  );
}

function initialSelections(item: PublicMenuItem) {
  return Object.fromEntries(
    item.optionGroups
      .filter((group) => group.requiredIfOptionId === null)
      .map((group) => [
        group.id,
        group.options
          .filter((option) => option.isAvailable && option.isDefault)
          .map((option) => option.id),
      ])
      .filter(([, optionIds]) => optionIds.length > 0),
  );
}

export function MenuBrowser({
  categories,
  locationId,
  featuredItems = [],
  mode = "full",
}: {
  categories: PublicMenuCategory[];
  locationId: string;
  featuredItems?: PublicMenuItem[];
  mode?: "full" | "featured";
}) {
  const [activeItem, setActiveItem] = useState<PublicMenuItem | null>(null);
  const [selections, setSelections] = useState<Record<string, string[]>>({});
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState("");
  const [invalidGroups, setInvalidGroups] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [toastKey, setToastKey] = useState<number | null>(null);
  const [activeCategoryId, setActiveCategoryId] = useState(
    categories[0]?.id ?? "",
  );
  const [livePrice, setLivePrice] = useState<{
    key: string;
    subtotalCents: number;
    depositCents: number;
    totalCents: number;
  } | null>(null);
  const [priceErrorKey, setPriceErrorKey] = useState<string | null>(null);
  const priceRequest = useRef(0);
  const priceKey = activeItem
    ? `${activeItem.id}:${quantity}:${JSON.stringify(selections)}`
    : "";
  const currentPrice = livePrice?.key === priceKey ? livePrice : null;
  const priceFailed = priceErrorKey === priceKey;

  useEffect(() => {
    if (mode !== "full") return;
    const sections = categories
      .map((category) => document.getElementById(`category-${category.id}`))
      .filter((section): section is HTMLElement => section !== null);
    if (!sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (left, right) =>
              left.boundingClientRect.top - right.boundingClientRect.top,
          )[0];
        if (visible?.target.id) {
          setActiveCategoryId(visible.target.id.replace("category-", ""));
        }
      },
      { rootMargin: "-150px 0px -65% 0px", threshold: [0, 0.1] },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [categories, mode]);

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
      strict: false,
    })
      .then((result) => {
        if (requestId !== priceRequest.current) return;
        setLivePrice(
          result.ok
            ? {
                key: requestKey,
                subtotalCents: result.subtotalCents,
                depositCents: result.depositCents,
                totalCents: result.totalCents,
              }
            : null,
        );
        setPriceErrorKey(result.ok ? null : requestKey);
      })
      .catch(() => {
        if (requestId !== priceRequest.current) return;
        setLivePrice(null);
        setPriceErrorKey(requestKey);
      });
  }, [activeItem, locationId, priceKey, quantity, selections]);

  function openItem(item: PublicMenuItem) {
    setActiveItem(item);
    setSelections(initialSelections(item));
    setQuantity(1);
    setNote("");
    setInvalidGroups([]);
    setMessage(null);
    setLivePrice(null);
    setPriceErrorKey(null);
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
    setSelections((value) => {
      const updated = { ...value, [group.id]: next };
      const selectedIds = new Set(Object.values(updated).flat());
      for (const candidate of activeItem?.optionGroups ?? []) {
        if (
          candidate.requiredIfOptionId &&
          !selectedIds.has(candidate.requiredIfOptionId)
        ) {
          delete updated[candidate.id];
        }
      }
      return updated;
    });
    setInvalidGroups((groups) => groups.filter((id) => id !== group.id));
  }

  async function addToCart() {
    if (!activeItem) return;
    const parsed = selectionSchema.safeParse({ quantity, note, selections });
    const invalid = visibleGroups(activeItem, selections)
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

    let price: Awaited<ReturnType<typeof calculateMenuItemPrice>>;
    try {
      price = await calculateMenuItemPrice({
        locationId,
        itemId: activeItem.id,
        quantity,
        selections,
        strict: true,
      });
    } catch {
      setMessage(de.ordering.item.priceError);
      return;
    }
    if (!price.ok) {
      setMessage(
        price.reason === "unavailable"
          ? de.ordering.item.unavailable
          : de.ordering.item.selectionError,
      );
      return;
    }

    // Checkout will re-price again; this value is only the latest server estimate.
    const added = addCartItem(
      locationId,
      {
        lineId: crypto.randomUUID(),
        itemId: activeItem.id,
        quantity,
        optionIds: Object.values(selections).flat(),
        note,
      },
      () => window.confirm(de.ordering.cart.switchLocationConfirm),
    );
    if (added) {
      setActiveItem(null);
      setToastKey(Date.now());
    }
  }

  function scrollToCategory(
    event: MouseEvent<HTMLAnchorElement>,
    categoryId: string,
  ) {
    event.preventDefault();
    const target = document.getElementById(`category-${categoryId}`);
    if (!target) return;
    target.scrollIntoView({
      block: "start",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
    history.replaceState(null, "", `#category-${categoryId}`);
    setActiveCategoryId(categoryId);
  }

  function productCard(item: PublicMenuItem, featured = false) {
    return (
      <Card
        key={item.id}
        className={`group bg-charcoal relative aspect-square min-w-0 overflow-hidden p-0 text-white transition ${
          featured
            ? "w-[78vw] max-w-80 snap-start sm:w-72 lg:w-auto lg:max-w-none"
            : ""
        } ${item.isAvailable ? "hover:-translate-y-1 hover:shadow-xl" : "opacity-60"}`}
      >
        <MenuImage
          imageUrl={item.imageUrl}
          itemName={item.name}
          className="absolute inset-0 h-full"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 via-55% to-transparent" />
        <div className="absolute inset-x-0 bottom-0 grid gap-2 p-4 pr-14 sm:p-5 sm:pr-16">
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-base leading-snug font-extrabold sm:text-lg">
              {itemLabel(item)}
            </h3>
            <span className="text-sun shrink-0 font-extrabold">
              {formatEuro(item.priceCents)}
            </span>
          </div>
          {item.description && (
            <p className="line-clamp-2 text-sm leading-5 text-white/80">
              {item.description}
            </p>
          )}
          {item.depositCents > 0 && (
            <p className="text-xs font-bold text-white/75">
              + {formatEuro(item.depositCents)} {de.ordering.item.deposit}
            </p>
          )}
          {item.allergens && item.allergens.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {item.allergens.map((allergen) => (
                <Badge
                  key={allergen}
                  className="bg-cream text-charcoal normal-case"
                >
                  {allergen}
                </Badge>
              ))}
            </div>
          )}
          {!item.isAvailable && (
            <p className="text-sun text-sm font-bold">
              {de.ordering.menu.unavailable}
            </p>
          )}
          {item.isAvailable && (
            <span
              aria-hidden="true"
              className="bg-ember text-cream absolute right-4 bottom-4 grid size-10 place-items-center rounded-full text-2xl font-bold shadow-md transition group-hover:scale-105"
            >
              +
            </span>
          )}
        </div>
        <button
          type="button"
          aria-label={de.ordering.menu.openItem}
          disabled={!item.isAvailable}
          onClick={() => openItem(item)}
          className="focus-visible:outline-ember absolute inset-0 rounded-[1.75rem] focus-visible:outline-3 focus-visible:outline-offset-[-3px] disabled:cursor-not-allowed"
        />
      </Card>
    );
  }

  return (
    <>
      {featuredItems.length > 0 && (
        <section
          aria-labelledby={mode === "full" ? "featured-title" : undefined}
        >
          {mode === "full" && (
            <h2
              id="featured-title"
              className="mb-6 text-3xl font-extrabold sm:text-4xl"
            >
              {de.home.featured.title}
            </h2>
          )}
          <div
            data-testid="featured-menu-items"
            className="grid snap-x snap-mandatory auto-cols-max grid-flow-col gap-4 overflow-x-auto px-1 pb-5 lg:grid-flow-row lg:grid-cols-4 lg:overflow-visible"
          >
            {featuredItems.map((item) => productCard(item, true))}
          </div>
        </section>
      )}

      {mode === "full" && (
        <>
          <div className="border-charcoal/10 bg-cream sticky top-[var(--public-header-height)] z-30 -mx-4 mt-8 border-y md:mx-0 md:rounded-2xl md:border">
            <nav
              aria-label={de.ordering.menu.eyebrow}
              data-testid="category-navigation"
              className="relative [scrollbar-width:none] overflow-x-auto px-4 py-3 [&::-webkit-scrollbar]:hidden"
            >
              <div className="flex w-max gap-2 pr-7">
                {categories.map((category) => {
                  const active = activeCategoryId === category.id;
                  return (
                    <a
                      key={category.id}
                      href={`#category-${category.id}`}
                      aria-current={active ? "true" : undefined}
                      onClick={(event) => scrollToCategory(event, category.id)}
                      className={`focus-visible:outline-ember rounded-full px-4 py-2 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
                        active
                          ? "bg-charcoal text-cream"
                          : "hover:bg-sun bg-white"
                      }`}
                    >
                      {category.name}
                    </a>
                  );
                })}
              </div>
            </nav>
            <div className="from-cream pointer-events-none absolute inset-y-0 left-0 w-5 bg-gradient-to-r to-transparent" />
            <div className="from-cream pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l to-transparent" />
          </div>

          <div className="mt-10 grid gap-16">
            {categories.map((category) => (
              <section
                key={category.id}
                id={`category-${category.id}`}
                data-menu-category
                className="scroll-mt-[calc(var(--public-header-height)+var(--category-bar-height)+1rem)]"
              >
                <div className="flex items-center gap-4">
                  <MenuImage
                    imageUrl={category.imageUrl}
                    itemName={category.name}
                    sizes="6rem"
                    className="size-24 shrink-0 rounded-2xl"
                  />
                  <h2 className="text-3xl font-extrabold sm:text-4xl">
                    {category.name}
                  </h2>
                </div>
                <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {category.items.map((item) => productCard(item))}
                </div>
              </section>
            ))}
          </div>
        </>
      )}

      {mode === "full" &&
        (() => {
          const codes = Array.from(
            new Set(
              categories.flatMap((category) =>
                category.items.flatMap((item) => item.allergens ?? []),
              ),
            ),
          ).filter((code): code is AllergenCode => code in ALLERGEN_LEGEND);
          if (codes.length === 0) return null;
          return (
            <aside className="border-charcoal/10 text-charcoal/65 mt-12 rounded-2xl border bg-white p-5 text-sm">
              <h2 className="font-black">{de.ordering.menu.allergenLegend}</h2>
              <p className="mt-2 leading-6">
                {codes.map(
                  (code, index) =>
                    `${index > 0 ? " · " : ""}${code} = ${ALLERGEN_LEGEND[code]}`,
                )}
              </p>
            </aside>
          );
        })()}

      {activeItem && (
        <Dialog
          open
          title={itemLabel(activeItem)}
          description={activeItem.description ?? undefined}
          closeLabel={de.ordering.item.close}
          onClose={() => setActiveItem(null)}
          footer={
            <Button
              size="lg"
              disabled={!activeItem.isAvailable || currentPrice === null}
              onClick={addToCart}
              className="w-full"
            >
              {de.ordering.item.addToCart} ·{" "}
              {priceFailed
                ? de.ordering.item.priceError
                : currentPrice === null
                  ? de.ordering.item.calculating
                  : formatEuro(currentPrice.totalCents)}
            </Button>
          }
        >
          <div className="grid gap-6">
            {visibleGroups(activeItem, selections).map((group) => (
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
                    {option.depositCents > 0 && (
                      <span className="text-charcoal/60 text-sm">
                        +{formatEuro(option.depositCents)}{" "}
                        {de.ordering.item.deposit}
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
            {priceFailed && !message && (
              <p role="alert" className="text-ember-dark text-sm font-bold">
                {de.ordering.item.priceError}
              </p>
            )}
            {!activeItem.isAvailable && (
              <p className="text-ember-dark text-sm font-bold">
                {de.ordering.item.unavailable}
              </p>
            )}
            {currentPrice && (
              <dl className="border-charcoal/10 grid gap-2 border-t pt-4 text-sm">
                <div className="flex justify-between gap-4">
                  <dt>{de.ordering.item.subtotal}</dt>
                  <dd className="font-bold">
                    {formatEuro(currentPrice.subtotalCents)}
                  </dd>
                </div>
                {currentPrice.depositCents > 0 && (
                  <div className="flex justify-between gap-4">
                    <dt>{de.ordering.item.deposit}</dt>
                    <dd className="font-bold">
                      {formatEuro(currentPrice.depositCents)}
                    </dd>
                  </div>
                )}
              </dl>
            )}
          </div>
        </Dialog>
      )}
      {toastKey !== null && (
        <CartAddedToast key={toastKey} onDismiss={() => setToastKey(null)} />
      )}
    </>
  );
}
