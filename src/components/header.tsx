import Link from "next/link";

import { logoutAction } from "@/actions/auth";
import { CartIcon, UserIcon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import type { AppRole } from "@/lib/auth/guards";
import { de } from "@/messages/de";

type HeaderAuth = {
  email: string;
  role: AppRole;
} | null;

const baseNavItems = [
  { href: "/", label: de.nav.home },
  { href: "/#ueber-uns", label: de.nav.about },
  { href: "/#standort", label: de.nav.location },
];

const iconLinkClass =
  "relative inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-3 text-sm font-bold text-charcoal transition hover:bg-charcoal/8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember";

export async function AuthenticatedHeader() {
  const currentUser = await getCurrentUser();
  return (
    <Header
      auth={
        currentUser
          ? { email: currentUser.user.email ?? "", role: currentUser.role }
          : null
      }
    />
  );
}

export function Header({ auth = null }: { auth?: HeaderAuth }) {
  const isAdmin = auth?.role === "manager" || auth?.role === "owner";
  const navItems = isAdmin
    ? [...baseNavItems, { href: "/admin", label: de.nav.admin }]
    : baseNavItems;

  return (
    <header className="border-charcoal/10 bg-cream/95 sticky top-0 z-40 border-b backdrop-blur-md">
      <div className="site-container flex min-h-18 items-center justify-between gap-4 py-3">
        <Logo />

        <nav
          aria-label={de.nav.mainLabel}
          className="hidden items-center gap-1 md:flex"
        >
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-charcoal/75 hover:bg-charcoal/8 hover:text-charcoal focus-visible:outline-ember rounded-full px-4 py-2 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/"
            aria-label={de.accessibility.cart}
            className={iconLinkClass}
          >
            <CartIcon className="size-5" />
            <span className="sr-only">{de.accessibility.cartCount}</span>
            <span
              aria-hidden="true"
              className="bg-ember grid size-5 place-items-center rounded-full text-[0.65rem] font-black text-white"
            >
              0
            </span>
          </Link>

          {auth ? (
            <details className="group relative">
              <summary
                aria-label={de.accessibility.account}
                className={`${iconLinkClass} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}
              >
                <UserIcon className="size-5" />
                <span className="hidden lg:inline">{de.nav.myAccount}</span>
              </summary>
              <div className="border-charcoal/10 absolute right-0 mt-2 grid min-w-56 gap-1 rounded-2xl border bg-white p-2 shadow-xl">
                <p className="text-charcoal/50 truncate px-3 py-2 text-xs">
                  {auth.email}
                </p>
                <Link
                  href="/account"
                  className="hover:bg-cream focus-visible:outline-ember rounded-xl px-3 py-2 text-sm font-bold focus-visible:outline-2"
                >
                  {de.nav.myAccount}
                </Link>
                {isAdmin && (
                  <Link
                    href="/admin"
                    className="hover:bg-cream focus-visible:outline-ember rounded-xl px-3 py-2 text-sm font-bold focus-visible:outline-2"
                  >
                    {de.nav.admin}
                  </Link>
                )}
                <form action={logoutAction}>
                  <button
                    type="submit"
                    className="text-ember hover:bg-ember/5 focus-visible:outline-ember w-full rounded-xl px-3 py-2 text-left text-sm font-bold focus-visible:outline-2"
                  >
                    {de.nav.logout}
                  </button>
                </form>
              </div>
            </details>
          ) : (
            <>
              <Link
                href="/login"
                aria-label={de.accessibility.account}
                className={iconLinkClass}
              >
                <UserIcon className="size-5" />
                <span className="hidden sm:inline">{de.nav.account}</span>
              </Link>
              <Link
                href="/register"
                className="bg-charcoal text-cream hover:bg-ember focus-visible:outline-ember hidden min-h-10 items-center rounded-full px-4 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 sm:inline-flex"
              >
                {de.nav.register}
              </Link>
            </>
          )}
        </div>
      </div>

      <nav
        aria-label={de.nav.mobileLabel}
        className="site-container flex items-center gap-1 overflow-x-auto pb-2 md:hidden"
      >
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="text-charcoal/75 focus-visible:outline-ember min-h-10 shrink-0 rounded-full px-4 py-2 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {item.label}
          </Link>
        ))}
        {!auth && (
          <Link
            href="/register"
            className="text-charcoal/75 focus-visible:outline-ember min-h-10 shrink-0 rounded-full px-4 py-2 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 sm:hidden"
          >
            {de.nav.register}
          </Link>
        )}
      </nav>
    </header>
  );
}
