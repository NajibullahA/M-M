"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

import {
  prepareReorderAction,
  type ReorderNotice,
} from "@/actions/account-orders";
import { Button } from "@/components/ui/button";
import { replaceCart } from "@/lib/cart";
import { de } from "@/messages/de";

function noticeText(notice: ReorderNotice) {
  if (notice.code === "option_unavailable")
    return de.auth.account.orderHistory.unavailableOption
      .replace("{option}", notice.option)
      .replace("{item}", notice.item);
  return (
    notice.code === "item_unavailable"
      ? de.auth.account.orderHistory.unavailableItem
      : de.auth.account.orderHistory.invalidConfiguration
  ).replace("{item}", notice.item);
}

export function ReorderButton({ orderId }: { orderId: string }) {
  const [pending, startTransition] = useTransition();
  const [notices, setNotices] = useState<ReorderNotice[]>([]);
  const [locationSlug, setLocationSlug] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  return (
    <div className="mt-4 grid gap-3">
      <Button
        size="sm"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setFailed(false);
            const result = await prepareReorderAction(orderId);
            if (!result.ok || !result.cart) {
              setNotices(result.ok ? result.notices : []);
              setFailed(true);
              return;
            }
            const saved = replaceCart(result.cart, () =>
              window.confirm(de.auth.account.orderHistory.differentBranch),
            );
            if (!saved) return;
            setNotices(result.notices);
            setLocationSlug(result.locationSlug);
          })
        }
      >
        {pending
          ? de.auth.account.orderHistory.reordering
          : de.auth.account.orderHistory.reorder}
      </Button>
      {locationSlug && (
        <p
          role="status"
          className="bg-leaf/10 text-leaf rounded-xl p-3 text-sm font-bold"
        >
          {de.auth.account.orderHistory.reordered}{" "}
          <Link className="underline" href={`/bestellen/${locationSlug}`}>
            {de.auth.account.orderHistory.openMenu}
          </Link>
        </p>
      )}
      {notices.length > 0 && (
        <ul className="bg-sun/25 grid gap-1 rounded-xl p-3 text-sm font-bold">
          {notices.map((notice, index) => (
            <li key={`${notice.code}-${notice.item}-${index}`}>
              • {noticeText(notice)}
            </li>
          ))}
        </ul>
      )}
      {failed && (
        <p role="alert" className="text-ember text-sm font-bold">
          {de.auth.account.orderHistory.failed}
        </p>
      )}
    </div>
  );
}
