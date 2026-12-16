"use server";

import { createHash } from "node:crypto";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/get-current-user";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type AccountActionState = {
  status: "idle" | "success" | "error";
  error?: "invalid" | "failed" | "unauthorized" | "confirmedEmailRequired";
};

export const initialAccountActionState: AccountActionState = { status: "idle" };

const profileSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(6).max(40),
});

const addressSchema = z.object({
  id: z.union([z.literal(""), z.string().uuid()]).optional(),
  label: z.string().trim().min(1).max(60),
  fullName: z.string().trim().min(2).max(120),
  addressLine1: z.string().trim().min(3).max(160),
  addressLine2: z.string().trim().max(160).optional(),
  postalCode: z.string().trim().min(3).max(10),
  city: z.string().trim().min(2).max(120),
  isDefault: z.boolean(),
});

function formValues(formData: FormData) {
  return Object.fromEntries(formData.entries());
}

export async function updateProfileAction(
  _state: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  const parsed = profileSchema.safeParse(formValues(formData));
  if (!parsed.success) return { status: "error", error: "invalid" };
  const currentUser = await getCurrentUser();
  if (!currentUser) return { status: "error", error: "unauthorized" };
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName, phone: parsed.data.phone })
    .eq("id", currentUser.user.id);
  if (error) return { status: "error", error: "failed" };
  revalidatePath("/account");
  return { status: "success" };
}

export async function saveAddressAction(
  _state: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  const parsed = addressSchema.safeParse({
    ...formValues(formData),
    isDefault: formData.get("isDefault") === "on",
  });
  if (!parsed.success) return { status: "error", error: "invalid" };
  const currentUser = await getCurrentUser();
  if (!currentUser) return { status: "error", error: "unauthorized" };
  const supabase = await createClient();
  const value = {
    user_id: currentUser.user.id,
    label: parsed.data.label,
    full_name: parsed.data.fullName,
    address_line1: parsed.data.addressLine1,
    address_line2: parsed.data.addressLine2 || null,
    postal_code: parsed.data.postalCode,
    city: parsed.data.city,
    is_default: parsed.data.isDefault,
  };
  const result = parsed.data.id
    ? await supabase
        .from("saved_delivery_addresses")
        .update(value)
        .eq("id", parsed.data.id)
        .eq("user_id", currentUser.user.id)
        .select("id")
        .maybeSingle()
    : await supabase
        .from("saved_delivery_addresses")
        .insert(value)
        .select("id")
        .single();
  if (result.error || !result.data) return { status: "error", error: "failed" };
  revalidatePath("/account");
  return { status: "success" };
}

const idSchema = z.string().uuid();

export async function deleteAddressAction(input: unknown) {
  const parsed = idSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const };
  const currentUser = await getCurrentUser();
  if (!currentUser) return { ok: false as const };
  const supabase = await createClient();
  const { error } = await supabase
    .from("saved_delivery_addresses")
    .delete()
    .eq("id", parsed.data)
    .eq("user_id", currentUser.user.id);
  if (error) return { ok: false as const };
  revalidatePath("/account");
  return { ok: true as const };
}

export async function setDefaultAddressAction(input: unknown) {
  const parsed = idSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const };
  const currentUser = await getCurrentUser();
  if (!currentUser) return { ok: false as const };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("saved_delivery_addresses")
    .update({ is_default: true })
    .eq("id", parsed.data)
    .eq("user_id", currentUser.user.id)
    .select("id")
    .maybeSingle();
  if (error || !data) return { ok: false as const };
  revalidatePath("/account");
  return { ok: true as const };
}

export async function linkGuestOrdersAction(
  previousState: AccountActionState,
): Promise<AccountActionState> {
  void previousState;
  const currentUser = await getCurrentUser();
  if (!currentUser) return { status: "error", error: "unauthorized" };
  if (!currentUser.user.email_confirmed_at)
    return { status: "error", error: "confirmedEmailRequired" };
  const admin = createAdminClient();
  const { error } = await admin.rpc("link_confirmed_guest_orders", {
    p_user_id: currentUser.user.id,
  });
  if (error) return { status: "error", error: "failed" };
  revalidatePath("/account");
  revalidatePath("/account/bestellungen");
  return { status: "success" };
}

const deletionSchema = z.object({ confirmation: z.literal("KONTO LÖSCHEN") });

export async function deleteAccountAction(
  _state: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  const parsed = deletionSchema.safeParse(formValues(formData));
  if (!parsed.success) return { status: "error", error: "invalid" };
  const currentUser = await getCurrentUser();
  if (!currentUser?.user.email)
    return { status: "error", error: "unauthorized" };
  const emailHash = createHash("sha256")
    .update(currentUser.user.email.trim().toLowerCase())
    .digest("hex");
  const admin = createAdminClient();
  const { error } = await admin.rpc("delete_account_data", {
    p_user_id: currentUser.user.id,
    p_email_hash: emailHash,
  });
  if (error) return { status: "error", error: "failed" };
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login?message=account-deleted");
}
