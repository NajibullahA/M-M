import type { HTMLAttributes } from "react";

import { cn } from "@/lib/cn";

export function Badge({
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "bg-sun text-charcoal inline-flex items-center rounded-full px-3 py-1 text-xs font-extrabold tracking-[0.12em] uppercase",
        className,
      )}
      {...props}
    />
  );
}
