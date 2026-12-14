"use client";

import { useEffect, useState } from "react";

import { CART_UPDATED_EVENT, getCartQuantity } from "@/lib/cart";
import { de } from "@/messages/de";

export function CartIndicator() {
  const [quantity, setQuantity] = useState(0);

  useEffect(() => {
    const update = () => setQuantity(getCartQuantity());
    update();
    window.addEventListener(CART_UPDATED_EVENT, update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener(CART_UPDATED_EVENT, update);
      window.removeEventListener("storage", update);
    };
  }, []);

  return (
    <>
      <span className="sr-only" aria-live="polite">
        {quantity} {de.accessibility.cartCount}
      </span>
      <span
        aria-hidden="true"
        className="bg-ember grid size-5 place-items-center rounded-full text-[0.65rem] font-black text-white"
      >
        {quantity > 99 ? "99+" : quantity}
      </span>
    </>
  );
}
