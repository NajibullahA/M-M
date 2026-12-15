import type { Metadata } from "next";
import { Suspense } from "react";

import { CategoryManager } from "@/components/admin/category-manager";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { resolveAdminBranchSelection } from "@/lib/admin/context";
import { getAdminMenu } from "@/lib/admin/menu";
import { de } from "@/messages/de";

export const metadata: Metadata = { title: de.admin.menu.title };

async function MenuContent({
  searchParams,
}: {
  searchParams: Promise<{ branch?: string }>;
}) {
  const query = await searchParams;
  const { selection } = await resolveAdminBranchSelection(query.branch);
  if (!selection || selection === "all") {
    return <Card className="mt-6">{de.admin.menu.chooseBranch}</Card>;
  }
  const categories = await getAdminMenu(selection);
  return <CategoryManager locationId={selection} categories={categories} />;
}

export default function AdminMenuPage({
  searchParams,
}: {
  searchParams: Promise<{ branch?: string }>;
}) {
  return (
    <main id="main-content">
      <h1 className="font-display text-5xl">{de.admin.menu.title}</h1>
      <p className="text-charcoal/60 mt-2">{de.admin.menu.description}</p>
      <Suspense fallback={<Skeleton className="mt-7 h-[40rem]" />}>
        <MenuContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
