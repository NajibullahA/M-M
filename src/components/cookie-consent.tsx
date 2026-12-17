"use client";

import { useEffect, useState } from "react";

import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { de } from "@/messages/de";

export const CONSENT_STORAGE_KEY = "mm-cookie-consent-v1";
const reopenEvent = "mm-open-cookie-settings";

export function CookieConsent() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    queueMicrotask(() =>
      setOpen(localStorage.getItem(CONSENT_STORAGE_KEY) !== "necessary"),
    );
    const reopen = () => setOpen(true);
    window.addEventListener(reopenEvent, reopen);
    return () => window.removeEventListener(reopenEvent, reopen);
  }, []);

  function save() {
    localStorage.setItem(CONSENT_STORAGE_KEY, "necessary");
    setOpen(false);
  }

  return (
    <Dialog
      open={open}
      onClose={save}
      closeLabel={de.consent.close}
      title={de.consent.title}
      description={de.consent.description}
      footer={
        <Button className="w-full" onClick={save}>
          {de.consent.acceptNecessary}
        </Button>
      }
    >
      <div className="border-charcoal/15 rounded-2xl border bg-white p-4">
        <div className="flex items-center justify-between gap-4">
          <strong>{de.consent.necessary}</strong>
          <span className="text-leaf text-sm font-bold">
            {de.consent.alwaysActive}
          </span>
        </div>
        <p className="text-charcoal/65 mt-2 text-sm leading-6">
          {de.consent.necessaryDescription}
        </p>
      </div>
      <p className="text-charcoal/65 mt-4 text-sm leading-6">
        {de.consent.noOptional}
      </p>
    </Dialog>
  );
}

export function CookieSettingsButton() {
  return (
    <button
      type="button"
      className="text-cream/75 focus-visible:outline-orange w-fit rounded-sm text-left underline-offset-4 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
      onClick={() => window.dispatchEvent(new Event(reopenEvent))}
    >
      {de.consent.settings}
    </button>
  );
}
