import "server-only";

import { after } from "next/server";

import { processOrderEmailOutbox } from "@/lib/email/send-order-emails";

export function scheduleOrderEmails(orderId: string) {
  after(async () => {
    await processOrderEmailOutbox({ orderId, limit: 4 });
  });
}
