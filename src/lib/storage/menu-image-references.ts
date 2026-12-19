import "server-only";

import { MENU_IMAGE_BUCKET, pathFromPublicMenuImageUrl } from "./menu-images";
import type { createAdminClient } from "@/lib/supabase/admin";

type AdminClient = ReturnType<typeof createAdminClient>;

export async function removeMenuImageIfUnreferenced(
  admin: AdminClient,
  imageUrl: string,
  excluded: { itemId?: string; categoryId?: string } = {},
) {
  let items = admin
    .from("menu_items")
    .select("id", { count: "exact", head: true })
    .eq("image_url", imageUrl);
  if (excluded.itemId) items = items.neq("id", excluded.itemId);

  let categories = admin
    .from("categories")
    .select("id", { count: "exact", head: true })
    .eq("image_url", imageUrl);
  if (excluded.categoryId)
    categories = categories.neq("id", excluded.categoryId);

  const [itemResult, categoryResult] = await Promise.all([items, categories]);
  if (itemResult.error) throw itemResult.error;
  if (categoryResult.error) throw categoryResult.error;
  if ((itemResult.count ?? 0) > 0 || (categoryResult.count ?? 0) > 0) return;

  const path = pathFromPublicMenuImageUrl(imageUrl);
  if (!path) return;
  const { error } = await admin.storage.from(MENU_IMAGE_BUCKET).remove([path]);
  if (error) throw error;
}
