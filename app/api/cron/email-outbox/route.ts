import { timingSafeEqual } from "node:crypto";

import { processOrderEmailOutbox } from "@/lib/email/send-order-emails";

function authorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization") ?? "";
  const expected = secret ? `Bearer ${secret}` : "";
  const left = Buffer.from(authorization);
  const right = Buffer.from(expected);
  return (
    Boolean(secret) &&
    left.length === right.length &&
    timingSafeEqual(left, right)
  );
}

export async function GET(request: Request) {
  if (!authorized(request))
    return Response.json({ error: "unauthorized" }, { status: 401 });
  const result = await processOrderEmailOutbox({ limit: 50 });
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
