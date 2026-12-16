"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { previewCart } from "@/actions/menu";
import { CartIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  CART_UPDATED_EVENT,
  openCartDrawer,
  readCart,
  type StoredCart,
} from "@/lib/cart";
import { formatEuro } from "@/lib/money";
import { de } from "@/messages/de";

type Preview = Extract<Awaited<ReturnType<typeof previewCart>>, { ok: true }>;

export function MobileCartBar() {
  const pathname = usePathname();
  const [cart, setCart] = useState<StoredCart | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [previewKey, setPreviewKey] = useState("");
  const cartKey = cart ? JSON.stringify(cart) : "";
  const hiddenRoute =
    pathname === "/checkout" ||
    pathname.startsWith("/order/") ||
    pathname.startsWith("/admin");
  const quantity =
    cart?.lines.reduce((sum, line) => sum + line.quantity, 0) ?? 0;
  const visible = !hiddenRoute && quantity > 0;

  useEffect(() => {
    const update = () => setCart(readCart());
    update();
    window.addEventListener(CART_UPDATED_EVENT, update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener(CART_UPDATED_EVENT, update);
      window.removeEventListener("storage", update);
    };
  }, []);

  useEffect(() => {
    if (!cart?.lines.length) return;
    const requestKey = JSON.stringify(cart);
    let active = true;
    void previewCart(cart).then((result) => {
      if (active) {
        setPreview(result.ok ? result : null);
        setPreviewKey(requestKey);
      }
    });
    return () => {
      active = false;
    };
  }, [cart]);

  useEffect(() => {
    document.body.classList.toggle("cart-bar-visible", visible);
    return () => document.body.classList.remove("cart-bar-visible");
  }, [visible]);

  if (!visible) return null;

  const currentPreview =
    quantity > 0 && previewKey === cartKey ? preview : null;

  return (
    <div className="mobile-cart-safe-bottom border-charcoal/15 bg-cream fixed inset-x-0 bottom-0 z-[60] border-t px-3 pt-3 shadow-[0_-8px_24px_rgba(34,30,27,0.16)] md:hidden">
      <div className="mx-auto flex max-w-lg items-center gap-3">
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-black">
            {quantity} {de.ordering.cart.itemCount}
          </p>
          <p className="text-charcoal/65 truncate text-xs">
            {de.ordering.cart.subtotalIncludingDeposit}:{" "}
            <strong className="text-charcoal">
              {currentPreview
                ? formatEuro(
                    currentPreview.subtotalCents + currentPreview.depositCents,
                  )
                : de.ordering.cart.loadingPrice}
            </strong>
          </p>
        </div>
        <Button size="sm" onClick={openCartDrawer}>
          <CartIcon className="size-4" />
          {de.ordering.cart.viewCart}
        </Button>
      </div>
    </div>
  );
}
