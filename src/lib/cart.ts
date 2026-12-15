import { z } from "zod";

const storedCartItemSchema = z.object({
  id: z.string(),
  locationId: z.string().uuid(),
  itemId: z.string().uuid(),
  name: z.string(),
  quantity: z.number().int().min(1).max(20),
  optionIds: z.array(z.string().uuid()),
  note: z.string().max(500),
  priceEstimateCents: z.number().int().nonnegative(),
  depositEstimateCents: z.number().int().nonnegative(),
});

const cartSchema = z.array(storedCartItemSchema);
export type StoredCartItem = z.infer<typeof storedCartItemSchema>;

const STORAGE_KEY = "mm-cart";
export const CART_UPDATED_EVENT = "mm-cart-updated";

export function readCart(): StoredCartItem[] {
  try {
    const parsed = cartSchema.safeParse(
      JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]"),
    );
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

export function addCartItem(item: StoredCartItem) {
  const cart = readCart();
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...cart, item]));
  window.dispatchEvent(new Event(CART_UPDATED_EVENT));
}

export function getCartQuantity() {
  return readCart().reduce((total, item) => total + item.quantity, 0);
}
