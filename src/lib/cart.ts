import { z } from "zod";

import { cartLineSchema, type CartLine } from "@/lib/pricing/schemas";

const storedCartSchema = z.object({
  locationId: z.string().uuid(),
  type: z.enum(["pickup", "delivery"]),
  lines: z.array(cartLineSchema),
});

export type StoredCart = z.infer<typeof storedCartSchema>;
const STORAGE_KEY = "mm-cart-v2";
export const CART_UPDATED_EVENT = "mm-cart-updated";
export const CART_OPEN_EVENT = "mm-cart-open";

export function openCartDrawer() {
  window.dispatchEvent(new Event(CART_OPEN_EVENT));
}

export function readCart(): StoredCart | null {
  try {
    const parsed = storedCartSchema.safeParse(
      JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null"),
    );
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function saveCart(cart: StoredCart | null) {
  if (cart) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  else window.localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event(CART_UPDATED_EVENT));
}

export function addCartItem(
  locationId: string,
  line: CartLine,
  confirmLocationSwitch: () => boolean,
) {
  const current = readCart();
  if (
    current &&
    current.locationId !== locationId &&
    !confirmLocationSwitch()
  ) {
    return false;
  }
  const cart =
    current?.locationId === locationId
      ? current
      : { locationId, type: "pickup" as const, lines: [] };
  saveCart({ ...cart, lines: [...cart.lines, line] });
  return true;
}

export function updateCartLine(lineId: string, quantity: number) {
  const cart = readCart();
  if (!cart) return;
  const lines =
    quantity < 1
      ? cart.lines.filter((line) => line.lineId !== lineId)
      : cart.lines.map((line) =>
          line.lineId === lineId ? { ...line, quantity } : line,
        );
  saveCart(lines.length ? { ...cart, lines } : null);
}

export function setCartType(type: StoredCart["type"]) {
  const cart = readCart();
  if (cart) saveCart({ ...cart, type });
}

export function clearCart() {
  saveCart(null);
}

export function replaceCart(
  input: StoredCart,
  confirmLocationSwitch: () => boolean,
) {
  const parsed = storedCartSchema.safeParse(input);
  if (!parsed.success) return false;
  const current = readCart();
  if (
    current &&
    current.locationId !== parsed.data.locationId &&
    !confirmLocationSwitch()
  ) {
    return false;
  }
  saveCart(parsed.data);
  return true;
}

export function getCartQuantity() {
  return (
    readCart()?.lines.reduce((total, line) => total + line.quantity, 0) ?? 0
  );
}
