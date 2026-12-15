"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

import { selectAdminBranch } from "@/actions/admin-selection";
import type { AdminLocation } from "@/lib/admin/context";
import { de } from "@/messages/de";

export function BranchSwitcher({
  locations,
  initialSelection,
  isOwner,
}: {
  locations: AdminLocation[];
  initialSelection: string | "all" | null;
  isOwner: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const fromUrl = searchParams.get("branch");
  const allowed = new Set([
    ...locations.map(({ id }) => id),
    ...(isOwner ? ["all"] : []),
  ]);
  const selected = fromUrl && allowed.has(fromUrl) ? fromUrl : initialSelection;

  return (
    <label className="grid gap-1 text-xs font-black tracking-wide uppercase">
      {de.admin.branch}
      <select
        value={selected ?? ""}
        disabled={pending || locations.length === 0}
        onChange={(event) => {
          const value = event.target.value;
          startTransition(async () => {
            const result = await selectAdminBranch(value);
            if (!result.ok) return router.refresh();
            const params = new URLSearchParams(searchParams.toString());
            params.set("branch", value);
            router.push(`${pathname}?${params.toString()}`);
          });
        }}
        className="border-charcoal/15 min-h-11 min-w-48 rounded-xl border-2 bg-white px-3 text-sm font-bold normal-case disabled:opacity-60"
      >
        {isOwner && <option value="all">{de.admin.allBranches}</option>}
        {locations.map((location) => (
          <option key={location.id} value={location.id}>
            {location.name}
          </option>
        ))}
        {!isOwner && locations.length === 0 && (
          <option value="">{de.admin.noBranch}</option>
        )}
      </select>
    </label>
  );
}
