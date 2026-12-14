import type { Enums } from "@/types/database.types";

export type AppRole = Enums<"user_role">;
export type RouteAccess = "public" | "authenticated" | "admin";

export function getRouteAccess(pathname: string): RouteAccess {
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return "admin";
  if (pathname === "/account" || pathname.startsWith("/account/")) {
    return "authenticated";
  }
  return "public";
}

export function canAccessRoute(
  access: RouteAccess,
  user: { role: AppRole } | null,
) {
  if (access === "public") return true;
  if (!user) return false;
  if (access === "authenticated") return true;
  return user.role === "manager" || user.role === "owner";
}

export function isSafeRedirectPath(value: string | null | undefined) {
  return Boolean(
    value?.startsWith("/") && !value.startsWith("//") && !value.includes("\\"),
  );
}
