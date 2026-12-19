import Image from "next/image";
import Link from "next/link";

import type { PromoPoster as PromoPosterConfig } from "@/config/home-featured";
import { de } from "@/messages/de";

export function PromoPoster({ poster }: { poster: PromoPosterConfig | null }) {
  const content = poster ? (
    <div className="relative aspect-[2.4/1] min-h-44 overflow-hidden rounded-[2rem]">
      <Image
        src={poster.imageUrl}
        alt={poster.alt}
        fill
        sizes="(max-width: 1152px) calc(100vw - 2rem), 72rem"
        className="object-cover"
      />
    </div>
  ) : (
    <div className="bg-charcoal text-cream relative isolate flex min-h-48 overflow-hidden rounded-[2rem] px-6 py-8 sm:px-10">
      <div className="bg-ember absolute -top-20 -right-14 -z-10 size-72 rounded-full" />
      <div className="bg-sun absolute right-28 -bottom-28 -z-10 size-56 rounded-full opacity-90" />
      <div className="self-end">
        <p className="text-orange text-sm font-bold">M&amp;M Burger</p>
        <p className="mt-2 max-w-lg text-2xl leading-tight font-extrabold sm:text-4xl">
          {de.home.featured.posterPlaceholder}
        </p>
      </div>
    </div>
  );

  return poster ? <Link href={poster.href}>{content}</Link> : content;
}
