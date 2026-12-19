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
      <span className="bg-ember grid size-11 -rotate-3 place-items-center rounded-xl text-xl leading-none font-extrabold text-white shadow-[3px_3px_0_var(--color-sun)] transition-transform group-hover:rotate-0">
        {brandMark}
      </span>
      <span
        className={cn(
          "text-xl leading-none font-extrabold max-[359px]:hidden",
          inverse ? "text-cream" : "text-charcoal",
        )}
      >
        {brandWords.join(" ")}
      </span>
    </Link>
  );
}
