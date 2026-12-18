"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { canAccessBranch } from "@/lib/admin/permissions";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import {
  isMenuImagePathForItem,
  MENU_IMAGE_BUCKET,
  MENU_IMAGE_MAX_BYTES,
  MENU_IMAGE_MIME_TYPE,
  parseMenuImagePath,
  pathFromPublicMenuImageUrl,
} from "@/lib/storage/menu-images";
import { createAdminClient } from "@/lib/supabase/admin";
import { de } from "@/messages/de";

const inputSchema = z.object({
  itemId: z.string().uuid(),
  path: z.string().max(300),
});

const removeSchema = z.object({ itemId: z.string().uuid() });

export type ItemImageActionResult =
  | { ok: true; message: string; imageUrl: string | null; warning?: string }
  | {
      ok: false;
      message: string;
      step: ImageFailureStep;
      code: string;
    };

type ImageFailureStep =
  | "Validierung"
  | "Berechtigung"
  | "Speicherprüfung"
  | "Speichern"
  | "Altes Bild löschen"
  | "Cache";

type SupabaseLikeError = {
  code?: unknown;
  status?: unknown;
  statusCode?: unknown;
  name?: unknown;
};

function errorCode(error: unknown) {
  const candidate = error as SupabaseLikeError | null;
  for (const value of [
    candidate?.code,
    candidate?.statusCode,
    candidate?.status,
    candidate?.name,
  ]) {
    if (typeof value === "number") return String(value);
    if (typeof value === "string" && /^[A-Z0-9_-]{1,24}$/i.test(value))
      return value;
  }
  return "UNKNOWN";
}

function failure(
  step: ImageFailureStep,
  error: unknown,
  context: { itemId?: string } = {},
): ItemImageActionResult {
  const code = errorCode(error);
  console.error("admin_menu_image_failure", {
    step,
    code,
    itemId: context.itemId,
  });
  return {
    ok: false,
    step,
    code,
    message: `${de.admin.menu.errors.imageFailed} Fehler beim Schritt: ${step} (Code ${code}).`,
  };
}

async function authorizedItem(itemId: string) {
  const currentUser = await getCurrentUser();
  if (!currentUser) throw { code: "AUTH_REQUIRED" };
  const admin = createAdminClient();
  const { data: item, error } = await admin
    .from("menu_items")
    .select("id,location_id,image_url")
    .eq("id", itemId)
    .maybeSingle();
  if (error) throw error;
  if (!item) throw { code: "ITEM_NOT_FOUND" };
  if (
    !canAccessBranch(
      currentUser.role,
      currentUser.accessibleLocationIds,
      item.location_id,
    )
  )
    throw { code: "42501" };
  return { admin, item };
}

async function removeObject(
  admin: ReturnType<typeof createAdminClient>,
  path: string | null,
) {
  if (!path) return;
  const { error } = await admin.storage.from(MENU_IMAGE_BUCKET).remove([path]);
  if (error) throw error;
}

async function removeImageIfUnreferenced(
  admin: ReturnType<typeof createAdminClient>,
  imageUrl: string,
  excludedItemId: string,
) {
  const { count, error } = await admin
    .from("menu_items")
    .select("id", { count: "exact", head: true })
    .eq("image_url", imageUrl)
    .neq("id", excludedItemId);
  if (error) throw error;
  if ((count ?? 0) === 0)
    await removeObject(admin, pathFromPublicMenuImageUrl(imageUrl));
}

async function refreshImagePaths(
  admin: ReturnType<typeof createAdminClient>,
  locationId: string,
) {
  const { data, error } = await admin
    .from("locations")
    .select("slug")
    .eq("id", locationId)
    .maybeSingle();
  if (error) throw error;
  revalidatePath("/admin/speisekarte");
  if (data?.slug) revalidatePath(`/bestellen/${data.slug}`);
  revalidatePath("/");
}

export async function saveItemImageAction(
  input: unknown,
): Promise<ItemImageActionResult> {
  let parsedInput: z.infer<typeof inputSchema>;
  try {
    const parsed = inputSchema.safeParse(input);
    if (!parsed.success) throw { code: "INVALID_INPUT" };
    parsedInput = parsed.data;
    if (!parseMenuImagePath(parsedInput.path)) throw { code: "INVALID_PATH" };
  } catch (error) {
    return failure("Validierung", error);
  }

  let access: Awaited<ReturnType<typeof authorizedItem>>;
  try {
    access = await authorizedItem(parsedInput.itemId);
    if (
      !isMenuImagePathForItem(
        parsedInput.path,
        access.item.location_id,
        access.item.id,
      )
    )
      throw { code: "PATH_OWNERSHIP" };
  } catch (error) {
    return failure("Berechtigung", error, { itemId: parsedInput.itemId });
  }

  const { admin, item } = access;
  const filename = parsedInput.path.split("/").at(-1)!;
  const folder = parsedInput.path.slice(0, -(filename.length + 1));
  try {
    const { data, error } = await admin.storage
      .from(MENU_IMAGE_BUCKET)
      .list(folder, { limit: 2, search: filename });
    if (error) throw error;
    const uploaded = data.find((entry) => entry.name === filename);
    const size = Number(uploaded?.metadata?.size ?? 0);
    const mimetype = String(uploaded?.metadata?.mimetype ?? "");
    if (
      !uploaded ||
      size < 1 ||
      size > MENU_IMAGE_MAX_BYTES ||
      mimetype !== MENU_IMAGE_MIME_TYPE
    )
      throw { code: "INVALID_OBJECT" };
  } catch (error) {
    try {
      await removeObject(admin, parsedInput.path);
    } catch (cleanupError) {
      console.error("admin_menu_image_cleanup_failure", {
        step: "Speicherprüfung",
        code: errorCode(cleanupError),
        itemId: item.id,
      });
    }
    return failure("Speicherprüfung", error, { itemId: item.id });
  }

  const imageUrl = admin.storage
    .from(MENU_IMAGE_BUCKET)
    .getPublicUrl(parsedInput.path).data.publicUrl;
  try {
    const { data, error } = await admin
      .from("menu_items")
      .update({ image_url: imageUrl })
      .eq("id", item.id)
      .eq("location_id", item.location_id)
      .select("id")
      .single();
    if (error || !data) throw error ?? { code: "NO_ROW" };
  } catch (error) {
    try {
      await removeObject(admin, parsedInput.path);
    } catch (cleanupError) {
      console.error("admin_menu_image_cleanup_failure", {
        step: "Speichern",
        code: errorCode(cleanupError),
        itemId: item.id,
      });
    }
    return failure("Speichern", error, { itemId: item.id });
  }

  const oldPath = pathFromPublicMenuImageUrl(item.image_url);
  if (oldPath && oldPath !== parsedInput.path) {
    try {
      await removeImageIfUnreferenced(admin, item.image_url!, item.id);
    } catch (error) {
      // Restore the old database reference and remove the new object so a
      // failed replacement cannot silently leave an orphaned file.
      const { error: rollbackError } = await admin
        .from("menu_items")
        .update({ image_url: item.image_url })
        .eq("id", item.id);
      try {
        await removeObject(admin, parsedInput.path);
      } catch (cleanupError) {
        console.error("admin_menu_image_cleanup_failure", {
          step: "Altes Bild löschen",
          code: errorCode(cleanupError),
          itemId: item.id,
        });
      }
      return failure("Altes Bild löschen", rollbackError ?? error, {
        itemId: item.id,
      });
    }
  }

  try {
    await refreshImagePaths(admin, item.location_id);
  } catch (error) {
    const cacheFailure = failure("Cache", error, { itemId: item.id });
    return {
      ok: true,
      imageUrl,
      message: de.admin.menu.image.saved,
      warning: cacheFailure.message,
    };
  }

  return { ok: true, imageUrl, message: de.admin.menu.image.saved };
}

export async function removeItemImageAction(
  input: unknown,
): Promise<ItemImageActionResult> {
  let itemId: string;
  try {
    const parsed = removeSchema.safeParse(input);
    if (!parsed.success) throw { code: "INVALID_INPUT" };
    itemId = parsed.data.itemId;
  } catch (error) {
    return failure("Validierung", error);
  }

  let access: Awaited<ReturnType<typeof authorizedItem>>;
  try {
    access = await authorizedItem(itemId);
  } catch (error) {
    return failure("Berechtigung", error, { itemId });
  }
  const { admin, item } = access;
  if (!item.image_url)
    return { ok: true, imageUrl: null, message: de.admin.menu.image.removed };

  try {
    const { data, error } = await admin
      .from("menu_items")
      .update({ image_url: null })
      .eq("id", item.id)
      .eq("location_id", item.location_id)
      .select("id")
      .single();
    if (error || !data) throw error ?? { code: "NO_ROW" };
  } catch (error) {
    return failure("Speichern", error, { itemId: item.id });
  }

  try {
    await removeImageIfUnreferenced(admin, item.image_url, item.id);
  } catch (error) {
    const { error: rollbackError } = await admin
      .from("menu_items")
      .update({ image_url: item.image_url })
      .eq("id", item.id);
    return failure("Altes Bild löschen", rollbackError ?? error, {
      itemId: item.id,
    });
  }

  try {
    await refreshImagePaths(admin, item.location_id);
  } catch (error) {
    const cacheFailure = failure("Cache", error, { itemId: item.id });
    return {
      ok: true,
      imageUrl: null,
      message: de.admin.menu.image.removed,
      warning: cacheFailure.message,
    };
  }
  return { ok: true, imageUrl: null, message: de.admin.menu.image.removed };
}
