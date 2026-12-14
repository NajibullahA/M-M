import type { HTMLAttributes } from "react";

import { cn } from "@/lib/cn";

type ToastProps = HTMLAttributes<HTMLDivElement> & {
  tone?: "success" | "info" | "error";
};

const tones = {
  success: "border-leaf bg-leaf text-white",
  info: "border-charcoal bg-charcoal text-cream",
  error: "border-ember-dark bg-ember text-white",
};

export function Toast({ className, tone = "info", ...props }: ToastProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "rounded-2xl border-2 px-5 py-4 text-sm font-bold shadow-xl",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
