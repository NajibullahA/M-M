"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { previewCart } from "@/actions/menu";
import { CartIcon } from "@/components/icons";
import { Button, buttonClassName } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  CART_OPEN_EVENT,
  CART_UPDATED_EVENT,
  readCart,
  setCartType,
  updateCartLine,
  type StoredCart,
} from "@/lib/cart";
import { formatEuro } from "@/lib/money";
import { de } from "@/messages/de";

type Preview = Extract<Awaited<ReturnType<typeof previewCart>>, { ok: true }>;

function errorText(code: string) {
  return code in de.ordering.cart.errors
    ? de.ordering.cart.errors[code as keyof typeof de.ordering.cart.errors]
    : de.ordering.cart.errors.invalid;
}

export function CartDrawer({ className }: { className: string }) {
  const [open, setOpen] = useState(false);
  const [cart, setCart] = useState<StoredCart | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewKey, setPreviewKey] = useState("");
  const cartKey = cart ? JSON.stringify(cart) : "";

  useEffect(() => {
    const update = () => setCart(readCart());
    const show = () => setOpen(true);
    update();
    window.addEventListener(CART_UPDATED_EVENT, update);
    window.addEventListener(CART_OPEN_EVENT, show);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener(CART_UPDATED_EVENT, update);
      window.removeEventListener(CART_OPEN_EVENT, show);
      window.removeEventListener("storage", update);
    };
  }, []);

  useEffect(() => {
    if (!cart?.lines.length) return;
    const requestKey = JSON.stringify(cart);
    let active = true;
    void previewCart(cart).then((result) => {
      if (!active) return;
      if (result.ok) {
        setPreview(result);
        setError(null);
        setPreviewKey(requestKey);
      } else {
        setPreview(null);
        setError(errorText(result.code));
        setPreviewKey(requestKey);
      }
    });
    return () => {
      active = false;
    };
  }, [cart]);

  const quantity =
    cart?.lines.reduce((sum, line) => sum + line.quantity, 0) ?? 0;
  const currentPreview =
    quantity > 0 && previewKey === cartKey ? preview : null;
  const currentError = quantity > 0 && previewKey === cartKey ? error : null;
  const checkoutReason = !quantity
    ? de.ordering.cart.emptyCheckoutReason
    : !currentPreview && !currentError
      ? de.ordering.cart.checking
      : currentPreview?.checkoutError
        ? errorText(currentPreview.checkoutError)
        : currentError;
  const footer = (
    <div className="grid gap-3">
      {checkoutReason ? (
        <>
          <Button size="lg" disabled className="w-full">
            {de.ordering.cart.checkout}
          </Button>
          <p className="text-ember-dark text-center text-xs font-bold">
            {checkoutReason}
          </p>
        </>
      ) : (
        <Link
          href="/checkout"
          onClick={() => setOpen(false)}
          className={buttonClassName({ size: "lg", className: "w-full" })}
        >
          {de.ordering.cart.checkout}
        </Link>
      )}
      <Button
        variant="secondary"
        className="w-full"
        onClick={() => setOpen(false)}
      >
        {de.ordering.cart.continueShopping}
      </Button>
      <Link
        href="/lieferung"
        onClick={() => setOpen(false)}
        className="text-ember focus-visible:outline-ember mx-auto rounded-sm text-sm font-bold underline underline-offset-4 focus-visible:outline-2"
      >
        {de.nav.deliveryInfo}
      </Link>
    </div>
  );

  return (
    <>
      <button
        type="button"
        className={className}
        aria-label={de.accessibility.cart}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <CartIcon className="size-5" />
        <span className="sr-only" aria-live="polite">
          {quantity} {de.accessibility.cartCount}
        </span>
        {quantity > 0 && (
          <span
            aria-hidden="true"
            className="bg-ember grid size-5 place-items-center rounded-full text-[0.65rem] font-black text-white"
          >
            {quantity > 99 ? "99+" : quantity}
          </span>
        )}
      </button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        closeLabel={de.ordering.cart.close}
        title={de.ordering.cart.title}
        variant="drawer"
        footer={footer}
      >
        {!cart?.lines.length ? (
          <div className="grid min-h-full place-content-center gap-5 text-center">
            <p className="text-charcoal/60 font-bold">
              {de.ordering.cart.empty}
            </p>
            <Link
              href="/bestellen"
              onClick={() => setOpen(false)}
              className={buttonClassName({ variant: "primary" })}
            >
              {de.ordering.cart.backToMenu}
            </Link>
          </div>
        ) : (
          <div className="grid gap-5">
            <div className="flex gap-2">
              <Button
                size="sm"
                variant={cart.type === "pickup" ? "primary" : "secondary"}
                onClick={() => setCartType("pickup")}
              >
                {de.ordering.service.pickup}
              </Button>
              <Button
                size="sm"
                variant={cart.type === "delivery" ? "primary" : "secondary"}
                onClick={() => setCartType("delivery")}
              >
                {de.ordering.service.delivery}
              </Button>
            </div>
            <div className="grid gap-4">
              {cart.lines.map((line, index) => {
                const priced = currentPreview?.lines[index];
                return (
                  <article
                    key={line.lineId}
                    className="rounded-2xl bg-white p-4"
                  >
                    <div className="flex justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-bold">
                          {priced
                            ? `${priced.itemNumber ? `${priced.itemNumber} · ` : ""}${priced.name}`
                            : de.ordering.cart.loading}
                        </h3>
                        {priced?.options.length ? (
                          <p className="text-charcoal/55 mt-1 text-xs break-words">
                            {priced.options
                              .map((option) => option.name)
                              .join(", ")}
                          </p>
                        ) : null}
                        {line.note && (
                          <p className="text-charcoal/55 mt-1 text-xs break-words">
                            {line.note}
                          </p>
                        )}
                      </div>
                      {priced && (
                        <span className="text-ember shrink-0 font-bold">
                          {formatEuro(
                            priced.lineSubtotalCents + priced.lineDepositCents,
                          )}
                        </span>
                      )}
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        aria-label={de.ordering.item.decrease}
                        onClick={() =>
                          updateCartLine(line.lineId, line.quantity - 1)
                        }
                      >
                        −
                      </Button>
                      <span className="min-w-6 text-center font-bold">
                        {line.quantity}
                      </span>
                      <Button
                        size="sm"
                        variant="secondary"
                        aria-label={de.ordering.item.increase}
                        onClick={() =>
                          updateCartLine(line.lineId, line.quantity + 1)
                        }
                        disabled={line.quantity >= 20}
                      >
                        +
                      </Button>
                      <button
                        type="button"
                        className="text-ember ml-auto text-sm font-bold"
                        onClick={() => updateCartLine(line.lineId, 0)}
                      >
                        {de.ordering.cart.remove}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
            {currentError && (
              <p role="alert" className="text-ember text-sm font-bold">
                {currentError}
              </p>
            )}
            {currentPreview && (
              <dl className="grid gap-2 border-t pt-4 text-sm">
                <div className="flex justify-between">
                  <dt>{de.ordering.item.subtotal}</dt>
                  <dd>{formatEuro(currentPreview.subtotalCents)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>{de.ordering.item.deposit}</dt>
                  <dd>{formatEuro(currentPreview.depositCents)}</dd>
                </div>
                {cart.type === "delivery" && (
                  <div className="flex justify-between">
                    <dt>{de.ordering.cart.deliveryFee}</dt>
                    <dd>{formatEuro(currentPreview.deliveryFeeCents)}</dd>
                  </div>
                )}
                <div className="flex justify-between text-lg font-black">
                  <dt>{de.ordering.cart.total}</dt>
                  <dd>{formatEuro(currentPreview.totalCents)}</dd>
                </div>
              </dl>
            )}
          </div>
        )}
      </Dialog>
    </>
  );
}
