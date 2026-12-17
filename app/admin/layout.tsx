import { Suspense } from "react";
import type { Metadata } from "next";

import { AdminShell } from "@/components/admin/admin-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdminShellContext } from "@/lib/admin/context";

export const metadata: Metadata = { robots: { index: false, follow: false } };

async function SecuredAdminShell({ children }: { children: React.ReactNode }) {
  const { currentUser, locations, selection } = await getAdminShellContext();
  return (
    <AdminShell
      email={currentUser.user.email ?? ""}
      role={currentUser.role}
      locations={locations}
      selection={selection}
    >
      {children}
    </AdminShell>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<Skeleton className="m-6 min-h-[40rem]" />}>
      <SecuredAdminShell>{children}</SecuredAdminShell>
    </Suspense>
  );
}
