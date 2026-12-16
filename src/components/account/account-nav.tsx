import Link from "next/link";

import { buttonClassName } from "@/components/ui/button";
import { de } from "@/messages/de";

export function AccountNav() {
  return (
    <nav
      aria-label={de.auth.account.navigation}
      className="mt-6 flex flex-wrap gap-3"
    >
      <Link
        href="/account"
        className={buttonClassName({ variant: "secondary", size: "sm" })}
      >
        {de.auth.account.overview}
      </Link>
      <Link
        href="/account/bestellungen"
        className={buttonClassName({ variant: "secondary", size: "sm" })}
      >
        {de.auth.account.orders}
      </Link>
    </nav>
  );
}
