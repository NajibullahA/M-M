import type { Metadata } from "next";
import { Suspense } from "react";

import { logoutAction } from "@/actions/auth";
import {
  AddressManager,
  GuestOrderLink,
  PrivacyManager,
  ProfileForm,
} from "@/components/account/account-forms";
import { AccountNav } from "@/components/account/account-nav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getAccountOverview } from "@/lib/account/data";
import { de } from "@/messages/de";

export const metadata: Metadata = { title: de.auth.account.title };

async function AccountContent() {
  const { currentUser, addresses, linkableGuestOrders } =
    await getAccountOverview();

  return (
    <div className="mt-8 grid gap-6">
      <Card className="flex flex-wrap items-center justify-between gap-4 py-4">
        <div>
          <p className="font-bold">{currentUser.user.email}</p>
          <p className="text-charcoal/50 text-sm">
            {de.auth.roles[currentUser.role]}
          </p>
        </div>
        <form action={logoutAction}>
          <Button type="submit" variant="secondary" size="sm">
            {de.nav.logout}
          </Button>
        </form>
      </Card>
      <GuestOrderLink count={linkableGuestOrders} />
      <ProfileForm
        fullName={currentUser.profile.full_name ?? ""}
        phone={currentUser.profile.phone ?? ""}
      />
      <AddressManager addresses={addresses} />
      <PrivacyManager />
    </div>
  );
}

export default function AccountPage() {
  return (
    <main id="main-content" className="flex-1 py-14 sm:py-20">
      <div className="site-container max-w-4xl">
        <Badge>{de.nav.myAccount}</Badge>
        <h1 className="font-display mt-5 text-6xl leading-none sm:text-7xl">
          {de.auth.account.title}
        </h1>
        <p className="text-charcoal/65 mt-4">{de.auth.account.description}</p>
        <AccountNav />
        <Suspense fallback={<Skeleton className="mt-8 h-64" />}>
          <AccountContent />
        </Suspense>
      </div>
    </main>
  );
}
