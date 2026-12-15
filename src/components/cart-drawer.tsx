"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { previewCart } from "@/actions/menu";
import { CartIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  CART_UPDATED_EVENT,
  readCart,
  setCartType,
  updateCartLine,
  type StoredCart,
} from "@/lib/cart";
import { formatEuro } from "@/lib/money";
import { de } from "@/messages/de";

type Preview = Extract<Awaited<ReturnType<typeof previewCart>>, { ok: true }>;

export function CartDrawer({ className }: { className: string }) {
  const [open, setOpen] = useState(false);
  const [cart, setCart] = useState<StoredCart | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [error, setError] = useState<string | null>(null);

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
    let active = true;
    void previewCart(cart).then((result) => {
      if (!active) return;
      if (result.ok) {
        setPreview(result);
        setError(null);
      } else {
        setPreview(null);
        setError(
          result.code in de.ordering.cart.errors
            ? de.ordering.cart.errors[
                result.code as keyof typeof de.ordering.cart.errors
              ]
            : de.ordering.cart.errors.invalid,
        );
      }
    });
    return () => {
      active = false;
    };
  }, [cart]);

  const quantity =
    cart?.lines.reduce((sum, line) => sum + line.quantity, 0) ?? 0;

  return (
    <>
      <button
        type="button"
        className={className}
        aria-label={de.accessibility.cart}
        onClick={() => setOpen(true)}
      >
        <CartIcon className="size-5" />
        <span className="sr-only" aria-live="polite">
          {quantity} {de.accessibility.cartCount}
        </span>
        <span
          aria-hidden="true"
          className="bg-ember grid size-5 place-items-center rounded-full text-[0.65rem] font-black text-white"
        >
          {quantity > 99 ? "99+" : quantity}
        </span>
      </button>
      {open && (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            aria-label={de.ordering.cart.close}
            className="bg-charcoal/70 absolute inset-0"
            onClick={() => setOpen(false)}
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label={de.ordering.cart.title}
            className="bg-cream absolute inset-y-0 right-0 flex w-full max-w-md flex-col p-5 shadow-2xl sm:p-7"
          >
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-4xl">
                {de.ordering.cart.title}
              </h2>
              <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
                {de.ordering.cart.close}
              </Button>
            </div>
            {!cart?.lines.length ? (
              <p className="text-charcoal/60 my-auto text-center font-bold">
                {de.ordering.cart.empty}
              </p>
            ) : (
              <>
                <div className="mt-5 flex gap-2">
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
                <div className="mt-5 flex-1 space-y-4 overflow-y-auto">
                  {cart.lines.map((line, index) => {
                    const priced = preview?.lines[index];
                    return (
                      <article
                        key={line.lineId}
                        className="rounded-2xl bg-white p-4"
                      >
                        <div className="flex justify-between gap-3">
                          <div>
                            <h3 className="font-bold">
                              {priced
                                ? `${priced.itemNumber ? `${priced.itemNumber} · ` : ""}${priced.name}`
                                : de.ordering.cart.loading}
                            </h3>
                            {priced?.options.length ? (
                              <p className="text-charcoal/55 mt-1 text-xs">
                                {priced.options
                                  .map((option) => option.name)
                                  .join(", ")}
                              </p>
                            ) : null}
                            {line.note && (
                              <p className="text-charcoal/55 mt-1 text-xs">
                                {line.note}
                              </p>
                            )}
                          </div>
                          {priced && (
                            <span className="text-ember shrink-0 font-bold">
                              {formatEuro(
                                priced.lineSubtotalCents +
                                  priced.lineDepositCents,
                              )}
                            </span>
                          )}
                        </div>
                        <div className="mt-3 flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="secondary"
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
                            onClick={() =>
                              updateCartLine(line.lineId, line.quantity + 1)
                            }
                            disabled={line.quantity >= 20}
                          >
                            +
                          </Button>
                          <button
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
                {error && (
                  <p role="alert" className="text-ember mt-4 text-sm font-bold">
                    {error}
                  </p>
                )}
                {preview && (
                  <dl className="mt-5 grid gap-2 border-t pt-4 text-sm">
                    <div className="flex justify-between">
                      <dt>{de.ordering.item.subtotal}</dt>
                      <dd>{formatEuro(preview.subtotalCents)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>{de.ordering.item.deposit}</dt>
                      <dd>{formatEuro(preview.depositCents)}</dd>
                    </div>
                    {cart.type === "delivery" && (
                      <div className="flex justify-between">
                        <dt>{de.ordering.cart.deliveryFee}</dt>
                        <dd>{formatEuro(preview.deliveryFeeCents)}</dd>
                      </div>
                    )}
                    <div className="flex justify-between text-lg font-black">
                      <dt>{de.ordering.cart.total}</dt>
                      <dd>{formatEuro(preview.totalCents)}</dd>
                    </div>
                  </dl>
                )}
                <Link
                  href="/checkout"
                  onClick={() => setOpen(false)}
                  className="bg-ember mt-5 rounded-full px-5 py-3 text-center font-black text-white"
                >
                  {de.ordering.cart.checkout}
                </Link>
              </>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
