"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useTransition } from "react";

import {
  removeItemImageAction,
  saveItemImageAction,
} from "@/actions/admin-item-images";
import {
  removeCategoryImageAction,
  saveCategoryImageAction,
} from "@/actions/admin-category-images";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  buildMenuCategoryImagePath,
  buildMenuImagePath,
  MENU_IMAGE_BUCKET,
  MENU_IMAGE_MAX_EDGE,
  MENU_IMAGE_MIME_TYPE,
  validateProcessedMenuImage,
} from "@/lib/storage/menu-images";
import { createClient } from "@/lib/supabase/client";
import { de } from "@/messages/de";

const acceptedInputTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

type Drawable = {
  source: CanvasImageSource;
  width: number;
  height: number;
  close: () => void;
};

async function decodeImage(file: File): Promise<Drawable> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        close: () => bitmap.close(),
      };
    } catch {
      // Safari and some image encodings need the HTMLImageElement fallback.
    }
  }

  const url = URL.createObjectURL(file);
  const image = document.createElement("img");
  image.decoding = "async";
  try {
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("IMAGE_DECODE"));
      image.src = url;
    });
    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      close: () => URL.revokeObjectURL(url),
    };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

export async function processMenuImage(file: File) {
  if (!acceptedInputTypes.has(file.type)) throw new Error("IMAGE_TYPE");
  const decoded = await decodeImage(file);
  try {
    const scale = Math.min(
      1,
      MENU_IMAGE_MAX_EDGE / Math.max(decoded.width, decoded.height),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(decoded.width * scale));
    canvas.height = Math.max(1, Math.round(decoded.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("CANVAS_CONTEXT");
    context.drawImage(decoded.source, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, MENU_IMAGE_MIME_TYPE, 0.8),
    );
    if (!blob) throw new Error("WEBP_ENCODING");
    const validation = validateProcessedMenuImage(blob);
    if (validation) throw new Error(`IMAGE_${validation.toUpperCase()}`);
    return new File([blob], "menu-image.webp", {
      type: MENU_IMAGE_MIME_TYPE,
    });
  } finally {
    decoded.close();
  }
}

function clientErrorCode(error: unknown) {
  if (error && typeof error === "object") {
    for (const key of ["statusCode", "status", "code"] as const) {
      const value = (error as Record<string, unknown>)[key];
      if (typeof value === "number") return String(value);
      if (typeof value === "string" && /^[A-Z0-9_-]{1,24}$/i.test(value))
        return value;
    }
  }
  return error instanceof Error && /^[A-Z0-9_-]{1,24}$/i.test(error.message)
    ? error.message
    : "UNKNOWN";
}

type MenuImageEditorProps = {
  imageUrl: string | null;
  name: string;
  locationId: string;
  target:
    | { kind: "item"; itemId?: string }
    | { kind: "category"; categoryId: string };
};

function MenuImageEditor({
  imageUrl,
  name,
  locationId,
  target,
}: MenuImageEditorProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [processed, setProcessed] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [currentUrl, setCurrentUrl] = useState(imageUrl);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const isCategory = target.kind === "category";
  const categoryId = target.kind === "category" ? target.categoryId : null;
  const itemId = target.kind === "item" ? target.itemId : undefined;
  const targetId = categoryId ?? itemId;

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  async function choose(file: File | undefined) {
    setMessage(null);
    setError(null);
    setProcessed(null);
    setPreviewUrl(null);
    if (!file) return;
    if (!acceptedInputTypes.has(file.type)) {
      setError(de.admin.menu.image.invalidType);
      return;
    }
    try {
      const next = await processMenuImage(file);
      setProcessed(next);
      setPreviewUrl(URL.createObjectURL(next));
    } catch (processingError) {
      const code = clientErrorCode(processingError);
      setError(
        code === "IMAGE_SIZE"
          ? de.admin.menu.image.tooLarge
          : `${de.admin.menu.image.processingFailed} Fehler beim Schritt: Verarbeitung (Code ${code}).`,
      );
    }
  }

  function upload() {
    if (!targetId || !processed) return;
    startTransition(async () => {
      setMessage(null);
      setError(null);
      const path = isCategory
        ? buildMenuCategoryImagePath(
            locationId,
            categoryId!,
            crypto.randomUUID(),
          )
        : buildMenuImagePath(locationId, targetId, crypto.randomUUID());
      let supabase: ReturnType<typeof createClient>;
      try {
        supabase = createClient();
        const { error: uploadError } = await supabase.storage
          .from(MENU_IMAGE_BUCKET)
          .upload(path, processed, {
            cacheControl: "31536000",
            contentType: MENU_IMAGE_MIME_TYPE,
            upsert: false,
          });
        if (uploadError) throw uploadError;
      } catch (uploadError) {
        const code = clientErrorCode(uploadError);
        console.error("admin_menu_image_failure", {
          step: "Upload",
          code,
          targetId,
          target: target.kind,
        });
        setError(
          `${de.admin.menu.image.uploadFailed} Fehler beim Schritt: Upload (Code ${code}).`,
        );
        return;
      }

      let result:
        | Awaited<ReturnType<typeof saveItemImageAction>>
        | Awaited<ReturnType<typeof saveCategoryImageAction>>;
      try {
        result = isCategory
          ? await saveCategoryImageAction({
              categoryId: categoryId!,
              path,
            })
          : await saveItemImageAction({ itemId: targetId, path });
      } catch (actionError) {
        const code = clientErrorCode(actionError);
        const { error: cleanupError } = await supabase.storage
          .from(MENU_IMAGE_BUCKET)
          .remove([path]);
        console.error("admin_menu_image_failure", {
          step: "Speichern",
          code,
          cleanupCode: cleanupError ? clientErrorCode(cleanupError) : undefined,
          targetId,
          target: target.kind,
        });
        setError(
          `${de.admin.menu.errors.imageFailed} Fehler beim Schritt: Speichern (Code ${code}).`,
        );
        return;
      }
      if (!result.ok) {
        const { error: cleanupError } = await supabase.storage
          .from(MENU_IMAGE_BUCKET)
          .remove([path]);
        if (cleanupError) {
          console.error("admin_menu_image_cleanup_failure", {
            step: result.step,
            code: clientErrorCode(cleanupError),
            targetId,
            target: target.kind,
          });
        }
        setError(result.message);
        return;
      }
      setCurrentUrl(result.imageUrl);
      setProcessed(null);
      setPreviewUrl(null);
      if (inputRef.current) inputRef.current.value = "";
      setMessage(result.warning ?? result.message);
    });
  }

  function remove() {
    if (
      !targetId ||
      !window.confirm(
        isCategory
          ? de.admin.menu.categoryImage.removeConfirm
          : de.admin.menu.image.removeConfirm,
      )
    )
      return;
    startTransition(async () => {
      setMessage(null);
      setError(null);
      let result:
        | Awaited<ReturnType<typeof removeItemImageAction>>
        | Awaited<ReturnType<typeof removeCategoryImageAction>>;
      try {
        result = isCategory
          ? await removeCategoryImageAction({ categoryId: categoryId! })
          : await removeItemImageAction({ itemId: targetId });
      } catch (actionError) {
        const code = clientErrorCode(actionError);
        console.error("admin_menu_image_failure", {
          step: "Speichern",
          code,
          targetId,
          target: target.kind,
        });
        setError(
          `${de.admin.menu.errors.imageFailed} Fehler beim Schritt: Speichern (Code ${code}).`,
        );
        return;
      }
      if (!result.ok) return setError(result.message);
      setCurrentUrl(null);
      setProcessed(null);
      setPreviewUrl(null);
      if (inputRef.current) inputRef.current.value = "";
      setMessage(result.warning ?? result.message);
    });
  }

  const displayedUrl = previewUrl ?? currentUrl;

  return (
    <Card>
      <h2 className="font-display text-3xl">
        {isCategory
          ? de.admin.menu.categoryImage.title
          : de.admin.menu.item.image}
      </h2>
      {displayedUrl && (
        <div
          className={`relative mt-4 w-full overflow-hidden rounded-2xl bg-white ${isCategory ? "aspect-square max-w-sm" : "aspect-[4/3] max-w-xl"}`}
        >
          <Image
            src={displayedUrl}
            alt={
              previewUrl
                ? isCategory
                  ? de.admin.menu.categoryImage.preview
                  : de.admin.menu.image.preview
                : name
            }
            fill
            unoptimized={Boolean(previewUrl)}
            sizes="(max-width: 640px) 100vw, 36rem"
            className="object-cover"
          />
        </div>
      )}
      {targetId ? (
        <>
          <label className="mt-4 grid gap-2 text-sm font-bold">
            {isCategory
              ? de.admin.menu.categoryImage.choose
              : de.admin.menu.image.choose}
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="block w-full text-sm"
              disabled={pending}
              onChange={(event) => void choose(event.target.files?.[0])}
            />
          </label>
          <p className="text-charcoal/55 mt-2 text-sm">
            {isCategory
              ? de.admin.menu.categoryImage.hint
              : de.admin.menu.item.imageHint}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button
              onClick={upload}
              disabled={!processed || pending}
              aria-disabled={!processed || pending}
            >
              {pending
                ? isCategory
                  ? de.admin.menu.categoryImage.uploading
                  : de.admin.menu.image.uploading
                : isCategory
                  ? de.admin.menu.categoryImage.upload
                  : de.admin.menu.image.upload}
            </Button>
            {currentUrl && (
              <Button variant="danger" onClick={remove} disabled={pending}>
                {isCategory
                  ? de.admin.menu.categoryImage.remove
                  : de.admin.menu.image.remove}
              </Button>
            )}
          </div>
        </>
      ) : (
        <p className="text-charcoal/65 mt-4 text-sm">
          {de.admin.menu.image.saveItemFirst}
        </p>
      )}
      {error && (
        <p role="alert" className="text-ember-dark mt-4 text-sm font-bold">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="text-leaf mt-4 text-sm font-bold">
          {message}
        </p>
      )}
    </Card>
  );
}

export function ItemImageEditor({
  imageUrl,
  itemId,
  itemName,
  locationId,
}: {
  imageUrl: string | null;
  itemId?: string;
  itemName: string;
  locationId: string;
}) {
  return (
    <MenuImageEditor
      imageUrl={imageUrl}
      name={itemName}
      locationId={locationId}
      target={{ kind: "item", itemId }}
    />
  );
}

export function CategoryImageEditor({
  imageUrl,
  categoryId,
  categoryName,
  locationId,
}: {
  imageUrl: string | null;
  categoryId: string;
  categoryName: string;
  locationId: string;
}) {
  return (
    <MenuImageEditor
      imageUrl={imageUrl}
      name={categoryName}
      locationId={locationId}
      target={{ kind: "category", categoryId }}
    />
  );
}
