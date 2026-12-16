import { createHash } from "node:crypto";

import { getCurrentUser } from "@/lib/auth/get-current-user";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  const currentUser = await getCurrentUser();
  if (!currentUser?.user.email)
    return Response.json({ error: "unauthorized" }, { status: 401 });
  const admin = createAdminClient();
  const emailHash = createHash("sha256")
    .update(currentUser.user.email.trim().toLowerCase())
    .digest("hex");
  const { data: request, error: requestError } = await admin
    .from("privacy_requests")
    .insert({
      user_id: currentUser.user.id,
      email_hash: emailHash,
      type: "export",
      status: "pending",
    })
    .select("id")
    .single();
  if (requestError || !request)
    return Response.json({ error: "export_failed" }, { status: 500 });

  const [addresses, orders] = await Promise.all([
    admin
      .from("saved_delivery_addresses")
      .select(
        "label,full_name,address_line1,address_line2,postal_code,city,is_default,created_at,updated_at",
      )
      .eq("user_id", currentUser.user.id),
    admin
      .from("orders")
      .select(
        "id,order_number,order_date,location_id,type,status,payment_status,guest_email,guest_name,guest_phone,delivery_address_line1,delivery_address_line2,delivery_postal_code,delivery_city,subtotal_cents,deposit_cents,delivery_fee_cents,total_cents,notes,requested_time,created_at,order_items(item_number_snapshot,name_snapshot,unit_price_cents_snapshot,unit_deposit_cents_snapshot,quantity,options_snapshot,line_total_cents,line_deposit_cents,note),order_status_history(status,reason,changed_at)",
      )
      .eq("user_id", currentUser.user.id)
      .order("created_at"),
  ]);
  if (addresses.error || orders.error) {
    await admin
      .from("privacy_requests")
      .update({ status: "failed" })
      .eq("id", request.id);
    return Response.json({ error: "export_failed" }, { status: 500 });
  }
  await admin
    .from("privacy_requests")
    .update({ status: "completed", completed_at: new Date().toISOString() })
    .eq("id", request.id);
  const payload = {
    exportedAt: new Date().toISOString(),
    account: {
      id: currentUser.user.id,
      email: currentUser.user.email,
      createdAt: currentUser.user.created_at,
      profile: {
        fullName: currentUser.profile.full_name,
        phone: currentUser.profile.phone,
        role: currentUser.profile.role,
      },
    },
    savedDeliveryAddresses: addresses.data,
    orders: orders.data,
  };
  return new Response(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="mm-burger-datenexport-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store, private",
    },
  });
}
