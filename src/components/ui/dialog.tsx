"use client";

import { createPortal } from "react-dom";
import {
  useEffect,
  useId,
  useRef,
  useSyncExternalStore,
  type KeyboardEvent,
  type ReactNode,
} from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

const focusableSelector = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

type DialogProps = {
  children: ReactNode;
  closeLabel: string;
  description?: string;
  footer?: ReactNode;
  onClose: () => void;
  open: boolean;
  title: string;
  variant?: "dialog" | "drawer";
};

export function Dialog({
  children,
  closeLabel,
  description,
  footer,
  onClose,
  open,
  title,
  variant = "dialog",
}: DialogProps) {
  const id = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const mounted = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  );
  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;

  useEffect(() => {
    if (!open) return;
    returnFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const body = document.body;
    const root = document.documentElement;
    const scrollY = window.scrollY;
    const previous = {
      bodyOverflow: body.style.overflow,
      bodyPosition: body.style.position,
      bodyTop: body.style.top,
      bodyWidth: body.style.width,
      rootOverflow: root.style.overflow,
    };
    body.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.width = "100%";
    root.style.overflow = "hidden";

    const frame = requestAnimationFrame(() => {
      const first =
        panelRef.current?.querySelector<HTMLElement>(focusableSelector);
      (first ?? panelRef.current)?.focus();
    });

    return () => {
      cancelAnimationFrame(frame);
      body.style.overflow = previous.bodyOverflow;
      body.style.position = previous.bodyPosition;
      body.style.top = previous.bodyTop;
      body.style.width = previous.bodyWidth;
      root.style.overflow = previous.rootOverflow;
      window.scrollTo(0, scrollY);
      returnFocusRef.current?.focus();
    };
  }, [open]);

  if (!mounted || !open) return null;

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key !== "Tab" || !panelRef.current) return;
    const focusable = Array.from(
      panelRef.current.querySelectorAll<HTMLElement>(focusableSelector),
    ).filter((element) => !element.hasAttribute("disabled"));
    if (focusable.length === 0) {
      event.preventDefault();
      panelRef.current.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return createPortal(
    <div
      className={cn(
        "fixed inset-0 z-[100] flex overflow-hidden",
        variant === "drawer"
          ? "items-stretch justify-end"
          : "items-end justify-center md:items-center md:p-4",
      )}
      onKeyDown={handleKeyDown}
    >
      <button
        type="button"
        aria-label={closeLabel}
        className="bg-charcoal/70 absolute inset-0 backdrop-blur-sm"
        onClick={onClose}
        data-overlay-backdrop
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        data-overlay-panel
        className={cn(
          "overlay-panel relative z-10 flex min-h-0 w-full flex-col overflow-hidden shadow-2xl outline-none",
          variant === "drawer"
            ? "h-[100dvh] max-h-[100dvh] md:max-w-[30rem]"
            : "max-h-[calc(100dvh-0.5rem)] rounded-t-[1.75rem] md:max-h-[min(90dvh,52rem)] md:max-w-lg md:rounded-[1.75rem]",
        )}
      >
        <div className="border-charcoal/10 flex shrink-0 items-start justify-between gap-5 border-b px-5 py-4 sm:px-7 sm:py-5">
          <div className="min-w-0">
            <h2 id={titleId} className="font-display text-3xl sm:text-4xl">
              {title}
            </h2>
            {description && (
              <p id={descriptionId} className="text-charcoal/70 mt-1 text-sm">
                {description}
              </p>
            )}
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            {closeLabel}
          </Button>
        </div>
        <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-5 py-5 sm:px-7">
          {children}
        </div>
        {footer && (
          <div className="border-charcoal/10 overlay-safe-bottom shrink-0 border-t px-5 pt-4 sm:px-7">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
