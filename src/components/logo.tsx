import Link from "next/link";

import { siteConfig } from "@/config/site";
import { cn } from "@/lib/cn";

const [brandMark, ...brandWords] = siteConfig.name.split(" ");

export function Logo({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link
      href="/"
      aria-label={siteConfig.name}
      className={cn(
        "group focus-visible:ring-ember inline-flex items-center gap-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-offset-4",
        inverse && "focus-visible:ring-offset-charcoal",
      )}
    >
      <span className="bg-ember font-display grid size-11 -rotate-3 place-items-center rounded-xl text-2xl leading-none text-white shadow-[3px_3px_0_var(--color-sun)] transition-transform group-hover:rotate-0">
        {brandMark}
      </span>
      <span
        className={cn(
          "font-display text-2xl leading-none tracking-wide",
          inverse ? "text-cream" : "text-charcoal",
        )}
      >
        {brandWords.join(" ")}
      </span>
    </Link>
  );
}
