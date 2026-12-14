import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { logoutAction } from "@/actions/auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { de } from "@/messages/de";

export const metadata: Metadata = { title: de.auth.account.title };

async function AccountContent() {
  const currentUser = await getCurrentUser();
  if (!currentUser) redirect("/login?next=/account");

  return (
    <Card className="mt-8 grid gap-6 sm:p-8">
      <dl className="grid gap-5 sm:grid-cols-2">
        <div>
          <dt className="text-charcoal/45 text-xs font-black tracking-wide uppercase">
            {de.auth.account.email}
          </dt>
          <dd className="mt-1 font-bold">{currentUser.user.email}</dd>
        </div>
        <div>
          <dt className="text-charcoal/45 text-xs font-black tracking-wide uppercase">
            {de.auth.account.role}
          </dt>
          <dd className="mt-1 font-bold">{de.auth.roles[currentUser.role]}</dd>
        </div>
        <div>
          <dt className="text-charcoal/45 text-xs font-black tracking-wide uppercase">
            {de.auth.account.locationCount}
          </dt>
          <dd className="mt-1 font-bold">
            {currentUser.accessibleLocationIds.length}
          </dd>
        </div>
      </dl>
      <form action={logoutAction}>
        <Button type="submit" variant="secondary">
          {de.nav.logout}
        </Button>
      </form>
    </Card>
  );
}

export default function AccountPage() {
  return (
    <main id="main-content" className="flex-1 py-14 sm:py-20">
      <div className="site-container max-w-3xl">
        <Badge>{de.nav.myAccount}</Badge>
        <h1 className="font-display mt-5 text-6xl leading-none sm:text-7xl">
          {de.auth.account.title}
        </h1>
        <p className="text-charcoal/65 mt-4">{de.auth.account.description}</p>
        <Suspense fallback={<Skeleton className="mt-8 h-64" />}>
          <AccountContent />
        </Suspense>
      </div>
    </main>
  );
}
