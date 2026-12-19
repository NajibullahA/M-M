import { describe, expect, it } from "vitest";

import {
  buildMenuCategoryImagePath,
  buildMenuImagePath,
  isMenuImagePathForCategory,
  isMenuImagePathForItem,
  MENU_IMAGE_MAX_BYTES,
  parseMenuCategoryImagePath,
  parseMenuImagePath,
  pathFromPublicMenuImageUrl,
  validateProcessedMenuImage,
} from "./menu-images";

const locationId = "11111111-1111-4111-8111-111111111111";
const itemId = "22222222-2222-4222-8222-222222222222";
const categoryId = "44444444-4444-4444-8444-444444444444";
const objectId = "33333333-3333-4333-8333-333333333333";
const path = `menu/${locationId}/${itemId}/${objectId}.webp`;

describe("menu image paths", () => {
  it("builds and parses the owned object path", () => {
    expect(buildMenuImagePath(locationId, itemId, objectId)).toBe(path);
    expect(parseMenuImagePath(path)).toEqual({
      locationId,
      itemId,
      objectId,
      path,
    });
    expect(isMenuImagePathForItem(path, locationId, itemId)).toBe(true);
  });

  it("builds and validates a category-owned object path", () => {
    const categoryPath = `menu/${locationId}/categories/${categoryId}/${objectId}.webp`;
    expect(buildMenuCategoryImagePath(locationId, categoryId, objectId)).toBe(
      categoryPath,
    );
    expect(parseMenuCategoryImagePath(categoryPath)).toEqual({
      locationId,
      categoryId,
      objectId,
      path: categoryPath,
    });
    expect(
      isMenuImagePathForCategory(categoryPath, locationId, categoryId),
    ).toBe(true);
    expect(isMenuImagePathForItem(categoryPath, locationId, itemId)).toBe(
      false,
    );
  });

  it("rejects a category path owned by another branch or category", () => {
    const categoryPath = `menu/${locationId}/categories/${categoryId}/${objectId}.webp`;
    expect(isMenuImagePathForCategory(categoryPath, locationId, itemId)).toBe(
      false,
    );
    expect(
      isMenuImagePathForCategory(
        categoryPath,
        "55555555-5555-4555-8555-555555555555",
        categoryId,
      ),
    ).toBe(false);
    expect(
      parseMenuCategoryImagePath(
        `menu/${locationId}/category/${categoryId}/${objectId}.webp`,
      ),
    ).toBeNull();
  });

  it.each([
    `other/${locationId}/${itemId}/${objectId}.webp`,
    `menu/${locationId}/${itemId}/photo.jpg`,
    `menu/${locationId}/${objectId}.webp`,
    "menu/not-a-uuid/item/file.webp",
  ])("rejects unsafe path %s", (value) => {
    expect(parseMenuImagePath(value)).toBeNull();
  });

  it("extracts legacy and current bucket URLs for cleanup", () => {
    expect(
      pathFromPublicMenuImageUrl(
        `https://example.supabase.co/storage/v1/object/public/menu-images/${path}`,
      ),
    ).toBe(path);
  });
});

describe("processed image validation", () => {
  it("accepts a WebP within the hard limit", () => {
    expect(
      validateProcessedMenuImage({ type: "image/webp", size: 15_000 }),
    ).toBeNull();
  });

  it("rejects other encodings and oversized output", () => {
    expect(
      validateProcessedMenuImage({ type: "image/png", size: 15_000 }),
    ).toBe("type");
    expect(
      validateProcessedMenuImage({
        type: "image/webp",
        size: MENU_IMAGE_MAX_BYTES + 1,
      }),
    ).toBe("size");
  });
});
