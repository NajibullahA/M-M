import Link from "next/link";

import { buttonClassName } from "@/components/ui/button";
import { de } from "@/messages/de";

export default function NotFound() {
  return (
    <main
      id="main-content"
      className="site-container flex flex-1 flex-col items-center justify-center py-24 text-center"
    >
      <p className="section-kicker">404</p>
      <h1 className="font-display mt-3 text-6xl">{de.errors.notFoundTitle}</h1>
      <p className="text-charcoal/65 mt-4 max-w-md">{de.errors.notFoundBody}</p>
      <Link href="/" className={buttonClassName({ className: "mt-8" })}>
        {de.errors.home}
      </Link>
    </main>
  );
}
