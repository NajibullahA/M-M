import Image from "next/image";

import { cn } from "@/lib/cn";

type MenuImageProps = {
  imageUrl: string | null;
  itemName: string;
  className?: string;
  sizes?: string;
};

export function MenuImage({
  imageUrl,
  itemName,
  className,
  sizes = "(max-width: 639px) 82vw, (max-width: 1023px) 44vw, 22rem",
}: MenuImageProps) {
  return (
    <div
      className={cn(
        "bg-cream-dark relative aspect-square w-full overflow-hidden",
        className,
      )}
    >
      {imageUrl ? (
        <Image
          src={imageUrl}
          alt={itemName}
          fill
          sizes={sizes}
          className="object-cover"
        />
      ) : (
        <Image
          src="/placeholders/menu-item.svg"
          alt=""
          aria-hidden="true"
          fill
          sizes={sizes}
          className="object-cover"
        />
      )}
    </div>
  );
}
