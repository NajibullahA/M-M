import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BranchForm } from "@/components/admin/branch-form";
import { DeleteBranchForm } from "@/components/admin/delete-branch-form";
import { Skeleton } from "@/components/ui/skeleton";
import { requireOwner } from "@/lib/admin/context";
import { getBranchEditorValue } from "@/lib/admin/locations";
import { de } from "@/messages/de";

async function EditBranchForm({ params }: { params: Promise<{ id: string }> }) {
  await requireOwner();
  const { id } = await params;
  const value = await getBranchEditorValue(id);
  if (!value) notFound();
  return (
    <>
      <BranchForm value={value} copyChoices={[]} />
      <div className="border-ember/20 mt-8 border-t pt-6">
        <DeleteBranchForm branchId={id} />
      </div>
    </>
  );
}

export default function EditBranchPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main id="main-content">
      <h1 className="font-display mb-6 text-5xl">{de.admin.locations.edit}</h1>
      <Suspense fallback={<Skeleton className="h-[60rem]" />}>
        <EditBranchForm params={params} />
      </Suspense>
    </main>
  );
}
