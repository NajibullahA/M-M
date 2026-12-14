import type { HTMLAttributes } from "react";

import { cn } from "@/lib/cn";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "border-charcoal/10 rounded-[1.75rem] border bg-white p-6 shadow-[0_18px_50px_rgba(34,30,27,0.08)]",
        className,
      )}
      {...props}
    />
  );
}
