"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import {
  createItemAction,
  initialItemActionState,
  updateItemAction,
} from "@/actions/admin-items";
import { Button, buttonClassName } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ALLERGEN_LEGEND } from "@/config/allergens";
import { euroInputValue } from "@/lib/admin/money";
import { parseEuroCents } from "@/lib/admin/money";
import { itemSchema } from "@/lib/admin/item-schema";
import { de } from "@/messages/de";

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

type ItemValue = {
  id?: string;
  categoryId: string;
  name: string;
  itemNumber: string | null;
  description: string | null;
  priceCents: number;
  depositCents: number;
  allergens: string[] | null;
  isAvailable: boolean;
  imageUrl: string | null;
};

async function compressImage(file: File) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", 0.82),
  );
  if (!blob || blob.size > MAX_IMAGE_BYTES) throw new Error("size");
  return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.webp`, {
    type: "image/webp",
  });
}

export function ItemForm({
  locationId,
  categories,
  value,
}: {
  locationId: string;
  categories: Array<{ id: string; name: string }>;
  value: ItemValue;
}) {
  const [image, setImage] = useState<File | null>(null);
  const [processingImage, setProcessingImage] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [clientErrors, setClientErrors] = useState<Record<string, string[]>>(
    {},
  );
  const serverAction = value.id
    ? updateItemAction.bind(null, value.id)
    : createItemAction;
  const actionWithImage = async (
    previous: typeof initialItemActionState,
    formData: FormData,
  ) => {
    if (image) formData.set("image", image);
    return serverAction(previous, formData);
  };
  const [state, action, pending] = useActionState(
    actionWithImage,
    initialItemActionState,
  );

  return (
    <form
      action={action}
      noValidate
      className="grid gap-6"
      onSubmit={(event) => {
        const formData = new FormData(event.currentTarget);
        const itemNumber = String(formData.get("itemNumber") ?? "").trim();
        const description = String(formData.get("description") ?? "").trim();
        const parsed = itemSchema.safeParse({
          locationId,
          categoryId: formData.get("categoryId"),
          name: formData.get("name"),
          itemNumber: itemNumber || null,
          description: description || null,
          priceCents: parseEuroCents(String(formData.get("price") ?? "")),
          depositCents: parseEuroCents(String(formData.get("deposit") ?? "")),
          allergens: formData.getAll("allergens"),
          isAvailable: formData.get("isAvailable") === "on",
          removeImage: formData.get("removeImage") === "on",
        });
        if (parsed.success) return setClientErrors({});
        event.preventDefault();
        const next = parsed.error.flatten().fieldErrors;
        setClientErrors(next);
        const first = Object.keys(next)[0];
        event.currentTarget
          .querySelector<HTMLElement>(
            `[name="${first === "priceCents" ? "price" : first === "depositCents" ? "deposit" : first}"]`,
          )
          ?.focus();
      }}
    >
      <input type="hidden" name="locationId" value={locationId} />
      {!state.ok && state.message && (
        <p
          role="alert"
          className="bg-ember/10 text-ember-dark rounded-xl p-4 font-bold"
        >
          {state.message}
        </p>
      )}
      {state.ok && state.message && (
        <p
          role="status"
          className="bg-leaf/10 text-leaf rounded-xl p-4 font-bold"
        >
          {state.message}
        </p>
      )}
      <Card>
        <h2 className="font-display text-3xl">{de.admin.menu.item.basic}</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Input
            name="name"
            label={de.admin.menu.item.name}
            defaultValue={value.name}
            required
            error={clientErrors.name?.[0] ?? state.fieldErrors?.name?.[0]}
          />
          <Input
            name="itemNumber"
            label={de.admin.menu.item.number}
            defaultValue={value.itemNumber ?? ""}
            error={
              clientErrors.itemNumber?.[0] ?? state.fieldErrors?.itemNumber?.[0]
            }
          />
          <label className="grid gap-2 text-sm font-bold sm:col-span-2">
            {de.admin.menu.item.category}
            <select
              name="categoryId"
              defaultValue={value.categoryId}
              className="border-charcoal/20 min-h-12 rounded-xl border-2 bg-white px-4"
              required
            >
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          <Input
            name="price"
            label={de.admin.menu.item.price}
            defaultValue={euroInputValue(value.priceCents)}
            inputMode="decimal"
            required
            error={
              clientErrors.priceCents?.[0] ?? state.fieldErrors?.priceCents?.[0]
            }
          />
          <Input
            name="deposit"
            label={de.admin.menu.item.deposit}
            defaultValue={euroInputValue(value.depositCents)}
            inputMode="decimal"
            required
            error={
              clientErrors.depositCents?.[0] ??
              state.fieldErrors?.depositCents?.[0]
            }
          />
          <label className="grid gap-2 text-sm font-bold sm:col-span-2">
            {de.admin.menu.item.description}
            <textarea
              name="description"
              defaultValue={value.description ?? ""}
              maxLength={500}
              aria-invalid={Boolean(
                clientErrors.description?.[0] ??
                state.fieldErrors?.description?.[0],
              )}
              aria-describedby={
                (clientErrors.description?.[0] ??
                state.fieldErrors?.description?.[0])
                  ? "item-description-error"
                  : undefined
              }
              className="border-charcoal/20 min-h-32 rounded-xl border-2 bg-white p-4"
            />
            {(clientErrors.description?.[0] ??
              state.fieldErrors?.description?.[0]) && (
              <span
                id="item-description-error"
                className="text-ember-dark font-normal"
              >
                {clientErrors.description?.[0] ??
                  state.fieldErrors?.description?.[0]}
              </span>
            )}
          </label>
        </div>
        <label className="mt-4 flex items-center gap-3 text-sm font-bold">
          <input
            type="checkbox"
            name="isAvailable"
            defaultChecked={value.isAvailable}
            className="accent-ember size-4"
          />
          {de.admin.menu.item.available}
        </label>
      </Card>

      <Card>
        <h2 className="font-display text-3xl">
          {de.admin.menu.item.allergens}
        </h2>
        <p className="text-charcoal/55 mt-1 text-sm">
          {de.admin.menu.item.noAllergens}
        </p>
        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          {Object.entries(ALLERGEN_LEGEND).map(([code, label]) => (
            <label
              key={code}
              className="border-charcoal/10 flex items-center gap-3 rounded-xl border p-3 text-sm font-bold"
            >
              <input
                type="checkbox"
                name="allergens"
                value={code}
                defaultChecked={value.allergens?.includes(code) ?? false}
                className="accent-ember size-4"
              />
              {code} – {label}
            </label>
          ))}
        </div>
      </Card>

      <Card>
        <h2 className="font-display text-3xl">{de.admin.menu.item.image}</h2>
        {value.imageUrl && (
          // Storage hosts vary by project; images are already compressed on upload.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={value.imageUrl}
            alt=""
            className="mt-4 h-48 rounded-2xl object-cover"
          />
        )}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="mt-4 block w-full text-sm"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            if (!file) return setImage(null);
            setProcessingImage(true);
            setImageError(null);
            try {
              setImage(await compressImage(file));
            } catch {
              setImage(null);
              setImageError(de.admin.menu.errors.imageFailed);
            } finally {
              setProcessingImage(false);
            }
          }}
        />
        <p className="text-charcoal/55 mt-2 text-sm">
          {de.admin.menu.item.imageHint}
        </p>
        {processingImage && (
          <p className="mt-2 text-sm font-bold">
            {de.admin.menu.item.processingImage}
          </p>
        )}
        {imageError && (
          <p role="alert" className="text-ember-dark mt-2 text-sm font-bold">
            {imageError}
          </p>
        )}
        {value.imageUrl && (
          <label className="mt-4 flex items-center gap-3 text-sm font-bold">
            <input
              type="checkbox"
              name="removeImage"
              className="accent-ember size-4"
            />
            {de.admin.menu.item.removeImage}
          </label>
        )}
      </Card>

      <div className="flex flex-wrap gap-3">
        <Button
          type="submit"
          size="lg"
          disabled={pending || processingImage || Boolean(imageError)}
        >
          {pending ? de.admin.menu.item.saving : de.admin.menu.item.save}
        </Button>
        <Link
          href={`/admin/speisekarte?branch=${locationId}`}
          className={buttonClassName({ variant: "secondary", size: "lg" })}
        >
          {de.admin.menu.item.back}
        </Link>
      </div>
    </form>
  );
}
