import { z } from "zod";

export const MENU_IMAGE_BUCKET = "menu-images";
export const MENU_IMAGE_MAX_BYTES = 2 * 1024 * 1024;
export const MENU_IMAGE_MAX_EDGE = 1600;
export const MENU_IMAGE_MIME_TYPE = "image/webp";

const uuid = z.string().uuid();
const pathSchema = z
  .string()
  .regex(
    /^menu\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.webp$/i,
  );
const categoryPathSchema = z
  .string()
  .regex(
    /^menu\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\/categories\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.webp$/i,
  );

export type MenuImagePath = {
  locationId: string;
  itemId: string;
  objectId: string;
  path: string;
};

export type MenuCategoryImagePath = {
  locationId: string;
  categoryId: string;
  objectId: string;
  path: string;
};

export function buildMenuImagePath(
  locationId: string,
  itemId: string,
  objectId: string,
) {
  for (const value of [locationId, itemId, objectId]) uuid.parse(value);
  return `menu/${locationId}/${itemId}/${objectId}.webp`;
}

export function buildMenuCategoryImagePath(
  locationId: string,
  categoryId: string,
  objectId: string,
) {
  for (const value of [locationId, categoryId, objectId]) uuid.parse(value);
  return `menu/${locationId}/categories/${categoryId}/${objectId}.webp`;
}

export function parseMenuImagePath(value: unknown): MenuImagePath | null {
  const parsed = pathSchema.safeParse(value);
  if (!parsed.success) return null;
  const [, locationId, itemId, filename] = parsed.data.split("/");
  return {
    locationId,
    itemId,
    objectId: filename.slice(0, -5),
    path: parsed.data,
  };
}

export function isMenuImagePathForItem(
  path: unknown,
  locationId: string,
  itemId: string,
) {
  const parsed = parseMenuImagePath(path);
  return Boolean(
    parsed && parsed.locationId === locationId && parsed.itemId === itemId,
  );
}

export function parseMenuCategoryImagePath(
  value: unknown,
): MenuCategoryImagePath | null {
  const parsed = categoryPathSchema.safeParse(value);
  if (!parsed.success) return null;
  const [, locationId, , categoryId, filename] = parsed.data.split("/");
  return {
    locationId,
    categoryId,
    objectId: filename.slice(0, -5),
    path: parsed.data,
  };
}

export function isMenuImagePathForCategory(
  path: unknown,
  locationId: string,
  categoryId: string,
) {
  const parsed = parseMenuCategoryImagePath(path);
  return Boolean(
    parsed &&
    parsed.locationId === locationId &&
    parsed.categoryId === categoryId,
  );
}

export function validateProcessedMenuImage(file: {
  size: number;
  type: string;
}) {
  if (file.type !== MENU_IMAGE_MIME_TYPE) return "type" as const;
  if (file.size < 1 || file.size > MENU_IMAGE_MAX_BYTES) return "size" as const;
  return null;
}

export function storagePublicPath(path: string) {
  return `/storage/v1/object/public/${MENU_IMAGE_BUCKET}/${path}`;
}

export function pathFromPublicMenuImageUrl(value: string | null) {
  if (!value) return null;
  try {
    const pathname = new URL(value).pathname;
    const marker = `/storage/v1/object/public/${MENU_IMAGE_BUCKET}/`;
    const index = pathname.indexOf(marker);
    return index === -1
      ? null
      : decodeURIComponent(pathname.slice(index + marker.length));
  } catch {
    return null;
  }
}
