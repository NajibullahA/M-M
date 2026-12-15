"use server";

import { cookies } from "next/headers";
import { z } from "zod";

import {
  ADMIN_BRANCH_COOKIE,
  getAccessibleAdminLocations,
  requireAdmin,
} from "@/lib/admin/context";
import { validateBranchSelection } from "@/lib/admin/permissions";

const selectionSchema = z.union([z.literal("all"), z.string().uuid()]);

export async function selectAdminBranch(input: unknown) {
  const parsed = selectionSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const };
  const currentUser = await requireAdmin();
  const locations = await getAccessibleAdminLocations(currentUser);
  const accessibleIds = locations.map(({ id }) => id);
  const validated = validateBranchSelection(
    currentUser.role,
    accessibleIds,
    parsed.data,
  );
  if (validated !== parsed.data) return { ok: false as const };
  (await cookies()).set(ADMIN_BRANCH_COOKIE, validated, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/admin",
    maxAge: 60 * 60 * 24 * 180,
  });
  return { ok: true as const };
}
