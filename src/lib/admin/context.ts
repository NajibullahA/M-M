import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { getCurrentUser, type CurrentUser } from "@/lib/auth/get-current-user";
import {
  canAccessBranch,
  canAccessAdmin,
  canManageOwnersOnly,
  validateBranchSelection,
} from "@/lib/admin/permissions";
import { createAdminClient } from "@/lib/supabase/admin";

export const ADMIN_BRANCH_COOKIE = "mm-admin-branch";

export type AdminLocation = {
  id: string;
  name: string;
  slug: string;
  archivedAt: string | null;
};

export async function requireAdmin(): Promise<CurrentUser> {
  const currentUser = await getCurrentUser();
  if (!currentUser || !canAccessAdmin(currentUser.role)) {
    redirect("/login?next=/admin&error=not-authorized");
  }
  return currentUser;
}

export async function requireOwner(): Promise<CurrentUser> {
  const currentUser = await requireAdmin();
  if (!canManageOwnersOnly(currentUser.role)) redirect("/admin");
  return currentUser;
}

export async function requireLocationAccess(locationId: string) {
  const currentUser = await requireAdmin();
  if (
    !canAccessBranch(
      currentUser.role,
      currentUser.accessibleLocationIds,
      locationId,
    )
  ) {
    return null;
  }
  const admin = createAdminClient();
  const { data: location } = await admin
    .from("locations")
    .select("id,name,slug,archived_at")
    .eq("id", locationId)
    .maybeSingle();
  if (!location || location.archived_at) return null;
  return { currentUser, location };
}

export async function getAccessibleAdminLocations(currentUser: CurrentUser) {
  const admin = createAdminClient();
  let query = admin
    .from("locations")
    .select("id,name,slug,archived_at")
    .is("archived_at", null)
    .order("name");
  if (currentUser.role === "manager") {
    if (currentUser.accessibleLocationIds.length === 0) return [];
    query = query.in("id", currentUser.accessibleLocationIds);
  }
  const { data, error } = await query;
  if (error) throw new Error("Admin-Filialen konnten nicht geladen werden.");
  return data.map((location) => ({
    id: location.id,
    name: location.name,
    slug: location.slug,
    archivedAt: location.archived_at,
  })) satisfies AdminLocation[];
}

export async function getAdminShellContext() {
  const currentUser = await requireAdmin();
  const locations = await getAccessibleAdminLocations(currentUser);
  const requested = (await cookies()).get(ADMIN_BRANCH_COOKIE)?.value;
  const selection = validateBranchSelection(
    currentUser.role,
    locations.map(({ id }) => id),
    requested,
  );
  return { currentUser, locations, selection };
}

export async function resolveAdminBranchSelection(requested?: string | null) {
  const currentUser = await requireAdmin();
  const locations = await getAccessibleAdminLocations(currentUser);
  const cookieValue = (await cookies()).get(ADMIN_BRANCH_COOKIE)?.value;
  const selection = validateBranchSelection(
    currentUser.role,
    locations.map(({ id }) => id),
    requested ?? cookieValue,
  );
  return { currentUser, locations, selection };
}
