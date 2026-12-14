import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { de } from "@/messages/de";

export const metadata: Metadata = { title: de.auth.admin.title };

async function AdminContent() {
  const currentUser = await getCurrentUser();
  if (!currentUser || !["manager", "owner"].includes(currentUser.role)) {
    redirect("/login?next=/admin&error=not-authorized");
  }

  return (
    <Card className="mt-8 sm:p-8">
      <p className="text-charcoal/65 leading-7">{de.auth.admin.description}</p>
    </Card>
  );
}

export default function AdminPage() {
  return (
    <main id="main-content" className="flex-1 py-14 sm:py-20">
      <div className="site-container max-w-3xl">
        <Badge>{de.nav.admin}</Badge>
        <h1 className="font-display mt-5 text-6xl leading-none sm:text-7xl">
          {de.auth.admin.title}
        </h1>
        <Suspense fallback={<Skeleton className="mt-8 h-40" />}>
          <AdminContent />
        </Suspense>
      </div>
    </main>
  );
}
