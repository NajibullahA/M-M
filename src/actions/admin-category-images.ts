"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { canManageBranchContent } from "@/lib/admin/permissions";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { removeMenuImageIfUnreferenced } from "@/lib/storage/menu-image-references";
import {
  isMenuImagePathForCategory,
  MENU_IMAGE_BUCKET,
  MENU_IMAGE_MAX_BYTES,
  MENU_IMAGE_MIME_TYPE,
  parseMenuCategoryImagePath,
} from "@/lib/storage/menu-images";
import { createAdminClient } from "@/lib/supabase/admin";
import { de } from "@/messages/de";

const saveSchema = z.object({
  categoryId: z.string().uuid(),
  path: z.string().max(300),
});
const removeSchema = z.object({ categoryId: z.string().uuid() });

type FailureStep =
  | "Validierung"
  | "Berechtigung"
  | "Speicherprüfung"
  | "Speichern"
  | "Altes Bild löschen"
  | "Cache";

type ActionResult =
  | { ok: true; message: string; imageUrl: string | null; warning?: string }
  | { ok: false; message: string; step: FailureStep; code: string };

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
  step: FailureStep,
  error: unknown,
  categoryId?: string,
): ActionResult {
  const code = errorCode(error);
  console.error("admin_category_image_failure", { step, code, categoryId });
  return {
    ok: false,
    step,
    code,
    message: `${de.admin.menu.errors.imageFailed} Fehler beim Schritt: ${step} (Code ${code}).`,
  };
}

async function authorizedCategory(categoryId: string) {
  const currentUser = await getCurrentUser();
  if (!currentUser) throw { code: "AUTH_REQUIRED" };
  const admin = createAdminClient();
  const { data: category, error } = await admin
    .from("categories")
    .select("id,location_id,image_url")
    .eq("id", categoryId)
    .maybeSingle();
  if (error) throw error;
  if (!category) throw { code: "CATEGORY_NOT_FOUND" };
  if (
    !canManageBranchContent(
      currentUser.role,
      currentUser.accessibleLocationIds,
      category.location_id,
    )
  )
    throw { code: "42501" };
  return { admin, category };
}

async function removeObject(
  admin: ReturnType<typeof createAdminClient>,
  path: string,
) {
  const { error } = await admin.storage.from(MENU_IMAGE_BUCKET).remove([path]);
  if (error) throw error;
}

async function refreshCategoryImagePaths(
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

export async function saveCategoryImageAction(
  input: unknown,
): Promise<ActionResult> {
  let value: z.infer<typeof saveSchema>;
  try {
    const parsed = saveSchema.safeParse(input);
    if (!parsed.success) throw { code: "INVALID_INPUT" };
    value = parsed.data;
    if (!parseMenuCategoryImagePath(value.path)) throw { code: "INVALID_PATH" };
  } catch (error) {
    return failure("Validierung", error);
  }

  let access: Awaited<ReturnType<typeof authorizedCategory>>;
  try {
    access = await authorizedCategory(value.categoryId);
    if (
      !isMenuImagePathForCategory(
        value.path,
        access.category.location_id,
        access.category.id,
      )
    )
      throw { code: "PATH_OWNERSHIP" };
  } catch (error) {
    return failure("Berechtigung", error, value.categoryId);
  }

  const { admin, category } = access;
  const filename = value.path.split("/").at(-1)!;
  const folder = value.path.slice(0, -(filename.length + 1));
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
      await removeObject(admin, value.path);
    } catch (cleanupError) {
      console.error("admin_category_image_cleanup_failure", {
        step: "Speicherprüfung",
        code: errorCode(cleanupError),
        categoryId: category.id,
      });
    }
    return failure("Speicherprüfung", error, category.id);
  }

  const imageUrl = admin.storage
    .from(MENU_IMAGE_BUCKET)
    .getPublicUrl(value.path).data.publicUrl;
  try {
    const { data, error } = await admin
      .from("categories")
      .update({ image_url: imageUrl })
      .eq("id", category.id)
      .eq("location_id", category.location_id)
      .select("id")
      .single();
    if (error || !data) throw error ?? { code: "NO_ROW" };
  } catch (error) {
    try {
      await removeObject(admin, value.path);
    } catch (cleanupError) {
      console.error("admin_category_image_cleanup_failure", {
        step: "Speichern",
        code: errorCode(cleanupError),
        categoryId: category.id,
      });
    }
    return failure("Speichern", error, category.id);
  }

  if (category.image_url && category.image_url !== imageUrl) {
    try {
      await removeMenuImageIfUnreferenced(admin, category.image_url, {
        categoryId: category.id,
      });
    } catch (error) {
      const { error: rollbackError } = await admin
        .from("categories")
        .update({ image_url: category.image_url })
        .eq("id", category.id);
      try {
        await removeObject(admin, value.path);
      } catch (cleanupError) {
        console.error("admin_category_image_cleanup_failure", {
          step: "Altes Bild löschen",
          code: errorCode(cleanupError),
          categoryId: category.id,
        });
      }
      return failure("Altes Bild löschen", rollbackError ?? error, category.id);
    }
  }

  try {
    await refreshCategoryImagePaths(admin, category.location_id);
  } catch (error) {
    const warning = failure("Cache", error, category.id);
    return {
      ok: true,
      imageUrl,
      message: de.admin.menu.categoryImage.saved,
      warning: warning.message,
    };
  }
  return {
    ok: true,
    imageUrl,
    message: de.admin.menu.categoryImage.saved,
  };
}

export async function removeCategoryImageAction(
  input: unknown,
): Promise<ActionResult> {
  let categoryId: string;
  try {
    const parsed = removeSchema.safeParse(input);
    if (!parsed.success) throw { code: "INVALID_INPUT" };
    categoryId = parsed.data.categoryId;
  } catch (error) {
    return failure("Validierung", error);
  }

  let access: Awaited<ReturnType<typeof authorizedCategory>>;
  try {
    access = await authorizedCategory(categoryId);
  } catch (error) {
    return failure("Berechtigung", error, categoryId);
  }
  const { admin, category } = access;
  if (!category.image_url) {
    return {
      ok: true,
      imageUrl: null,
      message: de.admin.menu.categoryImage.removed,
    };
  }

  try {
    const { data, error } = await admin
      .from("categories")
      .update({ image_url: null })
      .eq("id", category.id)
      .eq("location_id", category.location_id)
      .select("id")
      .single();
    if (error || !data) throw error ?? { code: "NO_ROW" };
  } catch (error) {
    return failure("Speichern", error, category.id);
  }

  try {
    await removeMenuImageIfUnreferenced(admin, category.image_url, {
      categoryId: category.id,
    });
  } catch (error) {
    const { error: rollbackError } = await admin
      .from("categories")
      .update({ image_url: category.image_url })
      .eq("id", category.id);
    return failure("Altes Bild löschen", rollbackError ?? error, category.id);
  }

  try {
    await refreshCategoryImagePaths(admin, category.location_id);
  } catch (error) {
    const warning = failure("Cache", error, category.id);
    return {
      ok: true,
      imageUrl: null,
      message: de.admin.menu.categoryImage.removed,
      warning: warning.message,
    };
  }
  return {
    ok: true,
    imageUrl: null,
    message: de.admin.menu.categoryImage.removed,
  };
}
