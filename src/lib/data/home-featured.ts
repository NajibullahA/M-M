import "server-only";

import { homeFeaturedConfig } from "@/config/home-featured";
import type { LocationMenu } from "@/types/menu";

/** Single data boundary so a future admin-managed source does not affect UI components. */
export function getHomeFeatured(menu: LocationMenu) {
  const items = menu.categories
    .flatMap((category) => category.items)
    .filter((item) =>
      item.itemNumber
        ? homeFeaturedConfig.itemNumbers.includes(item.itemNumber)
        : false,
    )
    .sort(
      (left, right) =>
        homeFeaturedConfig.itemNumbers.indexOf(left.itemNumber ?? "") -
        homeFeaturedConfig.itemNumbers.indexOf(right.itemNumber ?? ""),
    );

  return {
    items,
    showPromoPoster: homeFeaturedConfig.showPromoPoster,
    promoPoster: homeFeaturedConfig.promoPoster,
  };
}
