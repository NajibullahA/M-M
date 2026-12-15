"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { AdminActionState } from "@/lib/admin/branch-schema";
import { canManageOwnersOnly } from "@/lib/admin/permissions";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { createAdminClient } from "@/lib/supabase/admin";
import { siteConfig } from "@/config/site";
import { de } from "@/messages/de";

const staffSchema = z.object({
  email: z.string().trim().email().max(254),
  locationIds: z.array(z.string().uuid()).min(1).max(100),
});

async function ownerAllowed() {
  const user = await getCurrentUser();
  return Boolean(user && canManageOwnersOnly(user.role));
}

async function findUserByEmail(email: string) {
  const admin = createAdminClient();
  for (let page = 1; page <= 20; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage: 1000,
    });
    if (error) return null;
    const user = data.users.find(
      (candidate) => candidate.email?.toLowerCase() === email.toLowerCase(),
    );
    if (user) return user;
    if (data.users.length < 1000) return null;
  }
  return null;
}

export async function saveManagerAction(
  _state: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  if (!(await ownerAllowed()))
    return { status: "error", message: de.admin.staff.errors.forbidden };
  const parsed = staffSchema.safeParse({
    email: formData.get("email"),
    locationIds: formData.getAll("locationIds"),
  });
  if (!parsed.success)
    return {
      status: "error",
      message: de.admin.staff.errors.invalid,
      fieldErrors: parsed.error.flatten().fieldErrors,
    };

  const admin = createAdminClient();
  const uniqueLocationIds = Array.from(new Set(parsed.data.locationIds));
  const { data: locations } = await admin
    .from("locations")
    .select("id")
    .in("id", uniqueLocationIds)
    .is("archived_at", null);
  if ((locations?.length ?? 0) !== uniqueLocationIds.length) {
    return { status: "error", message: de.admin.staff.errors.invalid };
  }

  let user = await findUserByEmail(parsed.data.email);
  if (!user) {
    const callback = new URL("/auth/callback", siteConfig.url);
    callback.searchParams.set("next", "/account");
    const { data, error } = await admin.auth.admin.inviteUserByEmail(
      parsed.data.email,
      { redirectTo: callback.toString() },
    );
    if (error || !data.user)
      return { status: "error", message: de.admin.staff.errors.failed };
    user = data.user;
  }

  const [{ data: profile }, { data: previousAssignments }] = await Promise.all([
    admin.from("profiles").select("role").eq("id", user.id).maybeSingle(),
    admin.from("location_staff").select("location_id").eq("user_id", user.id),
  ]);
  if (profile?.role === "owner") {
    return { status: "error", message: de.admin.staff.errors.owner };
  }

  const { error: profileError } = await admin
    .from("profiles")
    .upsert({ id: user.id, role: "manager" }, { onConflict: "id" });
  if (profileError)
    return { status: "error", message: de.admin.staff.errors.failed };
  const { error: deleteError } = await admin
    .from("location_staff")
    .delete()
    .eq("user_id", user.id);
  if (deleteError)
    return { status: "error", message: de.admin.staff.errors.failed };
  const { error: assignmentError } = await admin.from("location_staff").insert(
    uniqueLocationIds.map((locationId) => ({
      user_id: user.id,
      location_id: locationId,
    })),
  );
  if (assignmentError) {
    await admin.from("location_staff").delete().eq("user_id", user.id);
    if (previousAssignments?.length) {
      await admin.from("location_staff").insert(
        previousAssignments.map(({ location_id }) => ({
          user_id: user.id,
          location_id,
        })),
      );
    }
    await admin
      .from("profiles")
      .update({ role: profile?.role ?? "customer" })
      .eq("id", user.id);
    return { status: "error", message: de.admin.staff.errors.failed };
  }
  revalidatePath("/admin");
  return { status: "success", message: de.admin.staff.saved };
}

export async function removeManagerAction(userId: string) {
  if (!(await ownerAllowed())) return;
  const id = z.string().uuid().safeParse(userId);
  if (!id.success) return;
  const admin = createAdminClient();
  const [{ data: profile }, { data: assignments }] = await Promise.all([
    admin.from("profiles").select("role").eq("id", id.data).maybeSingle(),
    admin.from("location_staff").select("location_id").eq("user_id", id.data),
  ]);
  if (profile?.role !== "manager") return;
  const { error: deleteError } = await admin
    .from("location_staff")
    .delete()
    .eq("user_id", id.data);
  if (deleteError) return;
  const { error: roleError } = await admin
    .from("profiles")
    .update({ role: "customer" })
    .eq("id", id.data);
  if (roleError) {
    if (assignments?.length) {
      await admin.from("location_staff").insert(
        assignments.map(({ location_id }) => ({
          user_id: id.data,
          location_id,
        })),
      );
    }
    return;
  }
  revalidatePath("/admin");
}
