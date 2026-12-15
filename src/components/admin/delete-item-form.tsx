"use client";

import { deleteItemAction } from "@/actions/admin-items";
import { Button } from "@/components/ui/button";
import { de } from "@/messages/de";

export function DeleteItemForm({ itemId }: { itemId: string }) {
  return (
    <form
      action={deleteItemAction.bind(null, itemId)}
      onSubmit={(event) => {
        if (!window.confirm(de.admin.menu.item.deleteConfirm))
          event.preventDefault();
      }}
    >
      <Button type="submit" variant="ghost" className="text-ember">
        {de.admin.menu.item.delete}
      </Button>
    </form>
  );
}
