"use client";

import { Button } from "@/components/ui/button";
import { de } from "@/messages/de";

export function PrintButton() {
  return (
    <Button onClick={() => window.print()}>
      {de.admin.orders.printView.print}
    </Button>
  );
}
