"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import {
  bulkCategoryPriceAction,
  createCategoryAction,
  deleteCategoryAction,
  renameCategoryAction,
  reorderCategoriesAction,
  toggleCategoryAction,
} from "@/actions/admin-categories";
import {
  duplicateItemAction,
  toggleItemAvailabilityAction,
} from "@/actions/admin-items";
import { CategoryImageEditor } from "@/components/admin/item-image-editor";
import { Button, buttonClassName } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatEuro } from "@/lib/money";
import { categoryNameSchema } from "@/lib/admin/menu-schema";
import { de } from "@/messages/de";

type Category = {
  id: string;
  name: string;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
  menu_items: Array<{
    id: string;
    item_number: string | null;
    name: string;
    price_cents: number;
    deposit_cents: number;
    is_available: boolean;
    image_url: string | null;
    sort_order: number;
  }>;
};

export function CategoryManager({
  locationId,
  categories,
}: {
  locationId: string;
  categories: Category[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [order, setOrder] = useState(categories.map(({ id }) => id));
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const categoryMap = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  );
  const displayOrder = [
    ...order.filter((id) => categoryMap.has(id)),
    ...categories.map(({ id }) => id).filter((id) => !order.includes(id)),
  ];

  function run(action: () => Promise<{ ok: boolean; message?: string }>) {
    startTransition(async () => {
      const result = await action();
      setMessage(
        result.ok ? null : (result.message ?? de.admin.menu.errors.failed),
      );
      if (result.ok) router.refresh();
    });
  }

  function dropBefore(targetId: string) {
    if (!draggedId || draggedId === targetId) return;
    const next = displayOrder.filter((id) => id !== draggedId);
    next.splice(next.indexOf(targetId), 0, draggedId);
    setOrder(next);
    setDraggedId(null);
    run(() => reorderCategoriesAction({ locationId, categoryIds: next }));
  }

  return (
    <div className="mt-7 grid gap-5">
      <Card>
        <h2 className="font-display text-3xl">{de.admin.menu.newCategory}</h2>
        <form
          className="mt-4 flex flex-wrap gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const name = String(new FormData(form).get("name") ?? "");
            const parsed = categoryNameSchema.safeParse(name);
            if (!parsed.success) {
              setMessage(
                parsed.error.issues[0]?.message ?? de.admin.menu.errors.invalid,
              );
              form.querySelector<HTMLElement>('[name="name"]')?.focus();
              return;
            }
            run(async () => {
              const result = await createCategoryAction({
                locationId,
                name: parsed.data,
              });
              if (result.ok) form.reset();
              return result;
            });
          }}
        >
          <label className="sr-only" htmlFor="new-category-name">
            {de.admin.menu.categoryName}
          </label>
          <input
            id="new-category-name"
            name="name"
            required
            maxLength={120}
            placeholder={de.admin.menu.categoryName}
            className="border-charcoal/20 min-h-12 flex-1 rounded-xl border-2 bg-white px-4"
          />
          <Button type="submit" disabled={pending}>
            {de.admin.menu.create}
          </Button>
        </form>
        {message && (
          <p role="alert" className="text-ember-dark mt-3 text-sm font-bold">
            {message}
          </p>
        )}
      </Card>

      {displayOrder.map((categoryId) => {
        const category = categoryMap.get(categoryId);
        if (!category) return null;
        return (
          <Card
            key={category.id}
            onDragOver={(event) => event.preventDefault()}
            onDrop={() => dropBefore(category.id)}
            className={!category.is_active ? "opacity-70" : undefined}
          >
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                draggable
                onDragStart={() => setDraggedId(category.id)}
                onKeyDown={(event) => {
                  if (event.key !== "ArrowUp" && event.key !== "ArrowDown")
                    return;
                  event.preventDefault();
                  const index = displayOrder.indexOf(category.id);
                  const target =
                    event.key === "ArrowUp" ? index - 1 : index + 1;
                  if (target < 0 || target >= displayOrder.length) return;
                  const next = [...displayOrder];
                  [next[index], next[target]] = [next[target], next[index]];
                  setOrder(next);
                  run(() =>
                    reorderCategoriesAction({
                      locationId,
                      categoryIds: next,
                    }),
                  );
                }}
                className="bg-charcoal text-cream cursor-grab rounded-lg px-3 py-2 font-black"
                aria-label={de.admin.menu.dragHint}
                title={de.admin.menu.dragHint}
              >
                ↕
              </button>
              <form
                className="flex min-w-60 flex-1 gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  const name = String(
                    new FormData(event.currentTarget).get("name") ?? "",
                  );
                  const parsed = categoryNameSchema.safeParse(name);
                  if (!parsed.success) {
                    setMessage(
                      parsed.error.issues[0]?.message ??
                        de.admin.menu.errors.invalid,
                    );
                    event.currentTarget
                      .querySelector<HTMLElement>('[name="name"]')
                      ?.focus();
                    return;
                  }
                  run(() =>
                    renameCategoryAction({
                      categoryId: category.id,
                      name: parsed.data,
                    }),
                  );
                }}
              >
                <input
                  name="name"
                  defaultValue={category.name}
                  required
                  className="border-charcoal/15 min-h-11 flex-1 rounded-xl border-2 px-3 font-black"
                />
                <Button
                  type="submit"
                  size="sm"
                  variant="secondary"
                  disabled={pending}
                >
                  {de.admin.menu.rename}
                </Button>
              </form>
              <Button
                size="sm"
                variant="ghost"
                disabled={pending}
                onClick={() =>
                  run(() =>
                    toggleCategoryAction({
                      categoryId: category.id,
                      active: !category.is_active,
                    }),
                  )
                }
              >
                {category.is_active
                  ? de.admin.menu.deactivate
                  : de.admin.menu.activate}
              </Button>
              <Link
                href={`/admin/speisekarte/artikel/neu?branch=${locationId}&category=${category.id}`}
                className={buttonClassName({ size: "sm" })}
              >
                {de.admin.menu.addItem}
              </Link>
            </div>

            <details
              data-testid={`category-image-${category.id}`}
              className="bg-cream mt-5 rounded-xl p-4"
            >
              <summary className="cursor-pointer font-black">
                {de.admin.menu.categoryImage.title}
              </summary>
              <div className="mt-4">
                <CategoryImageEditor
                  imageUrl={category.image_url}
                  categoryId={category.id}
                  categoryName={category.name}
                  locationId={locationId}
                />
              </div>
            </details>

            <div className="mt-5 grid gap-3">
              {category.menu_items.length === 0 && (
                <p className="text-charcoal/50 text-sm">
                  {de.admin.menu.noItems}
                </p>
              )}
              {category.menu_items.map((item) => (
                <article
                  key={item.id}
                  className="border-charcoal/10 flex flex-wrap items-center gap-3 rounded-2xl border p-4"
                >
                  {item.image_url && (
                    <Image
                      src={item.image_url}
                      alt={item.name}
                      width={56}
                      height={56}
                      sizes="56px"
                      className="size-14 rounded-xl object-cover"
                    />
                  )}
                  <div className="min-w-48 flex-1">
                    <h3 className="font-black">
                      {item.item_number ? `${item.item_number} · ` : ""}
                      {item.name}
                    </h3>
                    <p className="text-charcoal/55 text-sm">
                      {formatEuro(item.price_cents)}
                      {item.deposit_cents > 0
                        ? ` + ${formatEuro(item.deposit_cents)} ${de.ordering.item.deposit}`
                        : ""}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant={item.is_available ? "ghost" : "secondary"}
                    disabled={pending}
                    onClick={() =>
                      run(() =>
                        toggleItemAvailabilityAction({
                          itemId: item.id,
                          available: !item.is_available,
                        }),
                      )
                    }
                  >
                    {item.is_available
                      ? de.admin.menu.available
                      : de.admin.menu.soldOut}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={pending}
                    onClick={() =>
                      startTransition(async () => {
                        const result = await duplicateItemAction({
                          sourceItemId: item.id,
                          targetLocationId: locationId,
                          targetCategoryId: category.id,
                        });
                        if (result.ok && result.id)
                          router.push(
                            `/admin/speisekarte/artikel/${result.id}?branch=${locationId}`,
                          );
                        else
                          setMessage(
                            result.message ?? de.admin.menu.errors.failed,
                          );
                      })
                    }
                  >
                    {de.admin.menu.duplicate}
                  </Button>
                  <Link
                    href={`/admin/speisekarte/artikel/${item.id}?branch=${locationId}`}
                    className={buttonClassName({
                      variant: "secondary",
                      size: "sm",
                    })}
                  >
                    {de.admin.menu.editItem}
                  </Link>
                </article>
              ))}
            </div>

            <details className="bg-cream mt-5 rounded-xl p-4">
              <summary className="cursor-pointer font-black">
                {de.admin.menu.bulkPrices}
              </summary>
              <form
                className="mt-4 grid gap-3 sm:grid-cols-[12rem_1fr_auto]"
                onSubmit={(event) => {
                  event.preventDefault();
                  const data = new FormData(event.currentTarget);
                  run(() =>
                    bulkCategoryPriceAction({
                      categoryId: category.id,
                      mode: data.get("mode"),
                      value: data.get("value"),
                    }),
                  );
                }}
              >
                <select
                  name="mode"
                  className="border-charcoal/15 min-h-11 rounded-xl border-2 bg-white px-3"
                >
                  <option value="percentage">{de.admin.menu.percentage}</option>
                  <option value="fixed">{de.admin.menu.fixed}</option>
                </select>
                <input
                  name="value"
                  required
                  placeholder={de.admin.menu.bulkValue}
                  className="border-charcoal/15 min-h-11 rounded-xl border-2 px-3"
                />
                <Button type="submit" size="sm" disabled={pending}>
                  {de.admin.menu.apply}
                </Button>
              </form>
            </details>

            <details className="mt-3 rounded-xl bg-white">
              <summary className="text-ember cursor-pointer text-sm font-bold">
                {de.admin.menu.deleteCategory}
              </summary>
              <form
                className="mt-3 flex flex-wrap gap-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!window.confirm(de.admin.menu.deleteCategory)) return;
                  const target = String(
                    new FormData(event.currentTarget).get("target") ?? "",
                  );
                  run(() =>
                    deleteCategoryAction({
                      categoryId: category.id,
                      moveToCategoryId: target || null,
                    }),
                  );
                }}
              >
                <select
                  name="target"
                  className="border-charcoal/15 min-h-11 flex-1 rounded-xl border-2 bg-white px-3"
                >
                  <option value="">{de.admin.menu.doNotMove}</option>
                  {categories
                    .filter(({ id }) => id !== category.id)
                    .map((target) => (
                      <option key={target.id} value={target.id}>
                        {de.admin.menu.moveItemsTo}: {target.name}
                      </option>
                    ))}
                </select>
                <Button type="submit" variant="danger" disabled={pending}>
                  {de.admin.menu.deleteCategory}
                </Button>
              </form>
            </details>
          </Card>
        );
      })}
    </div>
  );
}
