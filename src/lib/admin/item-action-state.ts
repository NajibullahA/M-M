import type { MenuActionResult } from "@/lib/admin/menu-schema";

export type ItemActionState = MenuActionResult & {
  fieldErrors?: Record<string, string[]>;
};

export const initialItemActionState: ItemActionState = { ok: true };
