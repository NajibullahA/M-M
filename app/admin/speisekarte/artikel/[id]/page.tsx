import { notFound } from "next/navigation";
import { Suspense } from "react";

import { CopyItemForm } from "@/components/admin/copy-item-form";
import { DeleteItemForm } from "@/components/admin/delete-item-form";
import { ItemForm } from "@/components/admin/item-form";
import { OptionEditor } from "@/components/admin/option-editor";
import { Skeleton } from "@/components/ui/skeleton";
import { requireLocationAccess } from "@/lib/admin/context";
import {
  getAdminItemById,
  getLocationItemChoices,
  getOwnerCopyDestinations,
} from "@/lib/admin/menu";
import { de } from "@/messages/de";

async function EditItemContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getAdminItemById(id);
  if (!data) notFound();
  const access = await requireLocationAccess(data.item.location_id);
  if (!access) notFound();
  const [itemChoices, destinations] = await Promise.all([
    getLocationItemChoices(data.item.location_id),
    access.currentUser.role === "owner"
      ? getOwnerCopyDestinations()
      : Promise.resolve([]),
  ]);
  return (
    <div className="grid gap-6">
      <ItemForm
        locationId={data.item.location_id}
        categories={data.categories}
        value={{
          id: data.item.id,
          categoryId: data.item.category_id,
          name: data.item.name,
          itemNumber: data.item.item_number,
          description: data.item.description,
          priceCents: data.item.price_cents,
          depositCents: data.item.deposit_cents,
          allergens: data.item.allergens,
          isAvailable: data.item.is_available,
          imageUrl: data.item.image_url,
        }}
      />
      <OptionEditor
        itemId={data.item.id}
        groups={data.item.option_groups}
        itemChoices={itemChoices}
      />
      {access.currentUser.role === "owner" && (
        <CopyItemForm sourceItemId={data.item.id} destinations={destinations} />
      )}
      <div className="border-ember/20 border-t pt-5">
        <DeleteItemForm itemId={data.item.id} />
      </div>
    </div>
  );
}

export default function EditItemPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main id="main-content">
      <h1 className="font-display mb-6 text-5xl">{de.admin.menu.editItem}</h1>
      <Suspense fallback={<Skeleton className="h-[70rem]" />}>
        <EditItemContent params={params} />
      </Suspense>
    </main>
  );
}
