import type { AppRole } from "@/lib/auth/guards";

export type AdminBranchSelection = string | "all" | null;

export function canAccessAdmin(role: AppRole) {
  return role === "manager" || role === "owner";
}

export function canManageOwnersOnly(role: AppRole) {
  return role === "owner";
}

export function canAccessBranch(
  role: AppRole,
  accessibleLocationIds: readonly string[],
  locationId: string,
) {
  return role === "owner" || accessibleLocationIds.includes(locationId);
}

export function canManageBranchContent(
  role: AppRole,
  accessibleLocationIds: readonly string[],
  locationId: string,
) {
  return (
    role === "owner" ||
    (role === "manager" && accessibleLocationIds.includes(locationId))
  );
}

export function validateBranchSelection(
  role: AppRole,
  accessibleLocationIds: readonly string[],
  requested: string | null | undefined,
): AdminBranchSelection {
  if (requested === "all")
    return role === "owner" ? "all" : (accessibleLocationIds[0] ?? null);
  if (!requested)
    return role === "owner" ? "all" : (accessibleLocationIds[0] ?? null);
  return accessibleLocationIds.includes(requested)
    ? requested
    : role === "owner"
      ? "all"
      : (accessibleLocationIds[0] ?? null);
}
