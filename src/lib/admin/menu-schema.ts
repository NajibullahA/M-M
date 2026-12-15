export type MenuActionResult = {
  ok: boolean;
  message?: string;
  id?: string;
};

export const initialMenuActionResult: MenuActionResult = { ok: true };
