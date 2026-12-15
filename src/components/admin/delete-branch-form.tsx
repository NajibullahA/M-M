"use client";

import { deleteBranchAction } from "@/actions/admin-locations";
import { Button } from "@/components/ui/button";
import { de } from "@/messages/de";

export function DeleteBranchForm({ branchId }: { branchId: string }) {
  return (
    <form
      action={deleteBranchAction.bind(null, branchId)}
      onSubmit={(event) => {
        if (!window.confirm(de.admin.locations.deleteConfirm))
          event.preventDefault();
      }}
    >
      <Button type="submit" variant="ghost" className="text-ember">
        {de.admin.locations.delete}
      </Button>
    </form>
  );
}
