import { describe, expect, it } from "vitest";

import {
  buildMenuImagePath,
  isMenuImagePathForItem,
  MENU_IMAGE_MAX_BYTES,
  parseMenuImagePath,
  pathFromPublicMenuImageUrl,
  validateProcessedMenuImage,
} from "./menu-images";

const locationId = "11111111-1111-4111-8111-111111111111";
const itemId = "22222222-2222-4222-8222-222222222222";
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
