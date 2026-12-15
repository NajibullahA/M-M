import { Suspense } from "react";

import { ItemForm } from "@/components/admin/item-form";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { resolveAdminBranchSelection } from "@/lib/admin/context";
import { getAdminCategories } from "@/lib/admin/menu";
import { de } from "@/messages/de";

async function NewItemContent({
  searchParams,
}: {
  searchParams: Promise<{ branch?: string; category?: string }>;
}) {
  const query = await searchParams;
  const { selection } = await resolveAdminBranchSelection(query.branch);
  if (!selection || selection === "all")
    return <Card>{de.admin.menu.chooseBranch}</Card>;
  const categories = await getAdminCategories(selection);
  if (categories.length === 0) return <Card>{de.admin.menu.newCategory}</Card>;
  const categoryId = categories.some(({ id }) => id === query.category)
    ? query.category!
    : categories[0].id;
  return (
    <ItemForm
      locationId={selection}
      categories={categories}
      value={{
        categoryId,
        name: "",
        itemNumber: null,
        description: null,
        priceCents: 0,
        depositCents: 0,
        allergens: null,
        isAvailable: true,
        imageUrl: null,
      }}
    />
  );
}

export default function NewItemPage({
  searchParams,
}: {
  searchParams: Promise<{ branch?: string; category?: string }>;
}) {
  return (
    <main id="main-content">
      <h1 className="font-display mb-6 text-5xl">{de.admin.menu.addItem}</h1>
      <Suspense fallback={<Skeleton className="h-[55rem]" />}>
        <NewItemContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
