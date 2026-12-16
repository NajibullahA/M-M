import { timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";
import { z } from "zod";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const idSchema = z.string().uuid();
const tokenSchema = z.string().regex(/^[a-f0-9]{64}$/);
const attempts = new Map<string, { count: number; resetAt: number }>();
const orderSelect = `id,order_number,status,type,subtotal_cents,deposit_cents,delivery_fee_cents,total_cents,requested_time,created_at,user_id,guest_token,order_items(id,item_number_snapshot,name_snapshot,note,quantity,options_snapshot,line_total_cents,line_deposit_cents),order_status_history(id,status,reason,changed_at)`;

function limited(key: string) {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt < now) {
    attempts.set(key, { count: 1, resetAt: now + 60_000 });
    return false;
  }
  entry.count += 1;
  return entry.count > 30;
}

function tokensMatch(expected: string, provided: string) {
  const left = Buffer.from(expected);
  const right = Buffer.from(provided);
  return left.length === right.length && timingSafeEqual(left, right);
}

function sanitizeOrder(data: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(data).filter(
      ([key]) => key !== "guest_token" && key !== "user_id",
    ),
  );
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const id = idSchema.safeParse((await params).id);
  if (!id.success)
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown";
  if (limited(`${ip}:${id.data}`))
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });

  const sessionClient = await createClient();
  const {
    data: { user },
  } = await sessionClient.auth.getUser();
  if (user) {
    const { data } = await sessionClient
      .from("orders")
      .select(orderSelect)
      .eq("id", id.data)
      .maybeSingle();
    if (data) {
      return NextResponse.json(sanitizeOrder(data));
    }
  }

  const token = tokenSchema.safeParse(
    new URL(request.url).searchParams.get("token"),
  );
  if (!token.success)
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  const admin = createAdminClient();
  const { data } = await admin
    .from("orders")
    .select(orderSelect)
    .eq("id", id.data)
    .maybeSingle();
  if (!data?.guest_token || !tokensMatch(data.guest_token, token.data)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  return NextResponse.json(sanitizeOrder(data));
}
