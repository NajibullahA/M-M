import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

export async function getManagers() {
  const admin = createAdminClient();
  const [{ data: profiles, error }, { data: usersData }] = await Promise.all([
    admin
      .from("profiles")
      .select("id,full_name,location_staff(location_id)")
      .eq("role", "manager")
      .order("full_name"),
    admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
  ]);
  if (error) throw new Error("Mitarbeiter konnten nicht geladen werden.");
  const emails = new Map(
    (usersData?.users ?? []).map((user) => [user.id, user.email ?? ""]),
  );
  return (profiles ?? []).map((profile) => ({
    id: profile.id,
    fullName: profile.full_name,
    email: emails.get(profile.id) ?? "",
    locationIds: profile.location_staff.map(({ location_id }) => location_id),
  }));
}
