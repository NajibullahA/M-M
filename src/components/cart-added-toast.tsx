"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { Button, buttonClassName } from "@/components/ui/button";
import { Toast } from "@/components/ui/toast";
import { openCartDrawer } from "@/lib/cart";
import { de } from "@/messages/de";

export function CartAddedToast({ onDismiss }: { onDismiss: () => void }) {
  const [paused, setPaused] = useState(false);
  const remaining = useRef(6000);

  useEffect(() => {
    if (paused) return;
    const started = Date.now();
    const timer = window.setTimeout(onDismiss, remaining.current);
    return () => {
      window.clearTimeout(timer);
      remaining.current = Math.max(
        0,
        remaining.current - (Date.now() - started),
      );
    };
  }, [onDismiss, paused]);

  return (
    <Toast
      tone="success"
      className="fixed right-3 bottom-[calc(6.5rem+env(safe-area-inset-bottom))] left-3 z-[90] mx-auto max-w-xl md:right-6 md:bottom-6 md:left-auto md:mx-0 md:min-w-[26rem]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setPaused(false);
      }}
    >
      <p>{de.ordering.item.addedToCart}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            openCartDrawer();
            onDismiss();
          }}
        >
          {de.ordering.cart.goToCart}
        </Button>
        <Link
          href="/checkout"
          className={buttonClassName({
            size: "sm",
            className: "text-charcoal hover:bg-cream bg-white shadow-none",
          })}
        >
          {de.ordering.cart.checkout}
        </Link>
      </div>
    </Toast>
  );
}
