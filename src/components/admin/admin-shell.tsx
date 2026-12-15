import Link from "next/link";

import { BranchSwitcher } from "@/components/admin/branch-switcher";
import type { AdminLocation } from "@/lib/admin/context";
import type { AppRole } from "@/lib/auth/guards";
import { de } from "@/messages/de";

const navigation = [
  ["/admin", de.admin.nav.orders, false],
  ["/admin/speisekarte", de.admin.nav.menu, false],
  ["/admin/filialen", de.admin.nav.locations, true],
  ["/admin/mitarbeiter", de.admin.nav.staff, true],
  ["/admin/einstellungen", de.admin.nav.settings, false],
  ["/admin/umsatz", de.admin.nav.revenue, false],
] as const;

export function AdminShell({
  children,
  email,
  role,
  locations,
  selection,
}: {
  children: React.ReactNode;
  email: string;
  role: AppRole;
  locations: AdminLocation[];
  selection: string | "all" | null;
}) {
  const visibleNavigation = navigation.filter(
    ([, , ownerOnly]) => !ownerOnly || role === "owner",
  );
  return (
    <div className="admin-shell bg-charcoal/[0.035] flex min-h-screen flex-1">
      <aside className="bg-charcoal text-cream hidden w-64 shrink-0 p-5 lg:block">
        <p className="font-display text-3xl">{de.admin.title}</p>
        <nav aria-label={de.admin.navigation} className="mt-8 grid gap-2">
          {visibleNavigation.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className="hover:bg-cream/10 focus-visible:outline-ember rounded-xl px-4 py-3 text-sm font-bold focus-visible:outline-2"
            >
              {label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="border-charcoal/10 flex flex-wrap items-center justify-between gap-4 border-b bg-white px-4 py-4 sm:px-7">
          <nav
            aria-label={de.admin.navigation}
            className="flex max-w-full gap-2 overflow-x-auto lg:hidden"
          >
            {visibleNavigation.map(([href, label]) => (
              <Link
                key={href}
                href={href}
                className="bg-cream shrink-0 rounded-full px-3 py-2 text-xs font-bold"
              >
                {label}
              </Link>
            ))}
          </nav>
          <BranchSwitcher
            locations={locations}
            initialSelection={selection}
            isOwner={role === "owner"}
          />
          <div className="text-right text-sm">
            <p className="font-black">{email}</p>
            <p className="text-charcoal/55">
              {role === "owner" ? de.admin.roleOwner : de.admin.roleManager}
            </p>
          </div>
        </header>
        <div className="p-4 sm:p-7">{children}</div>
      </div>
    </div>
  );
}
