"use client";

import { useId, type KeyboardEvent, type ReactNode } from "react";

import { Button } from "@/components/ui/button";

type DialogProps = {
  children: ReactNode;
  closeLabel: string;
  description?: string;
  onClose: () => void;
  open: boolean;
  title: string;
};

export function Dialog({
  children,
  closeLabel,
  description,
  onClose,
  open,
  title,
}: DialogProps) {
  const id = useId();
  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;

  if (!open) return null;

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") onClose();
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <button
        type="button"
        aria-label={closeLabel}
        className="bg-charcoal/75 absolute inset-0 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        className="bg-cream relative z-10 w-full max-w-lg rounded-[1.75rem] p-6 shadow-2xl sm:p-8"
        onKeyDown={handleKeyDown}
      >
        <div className="mb-6 flex items-start justify-between gap-6">
          <div>
            <h2 id={titleId} className="font-display text-3xl">
              {title}
            </h2>
            {description && (
              <p id={descriptionId} className="text-charcoal/70 mt-2">
                {description}
              </p>
            )}
          </div>
          <Button autoFocus variant="ghost" size="sm" onClick={onClose}>
            {closeLabel}
          </Button>
        </div>
        {children}
      </div>
    </div>
  );
}
