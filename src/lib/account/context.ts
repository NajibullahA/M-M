import "server-only";

import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth/get-current-user";

export async function requireAccountUser() {
  const currentUser = await getCurrentUser();
  if (!currentUser) redirect("/login?next=/account");
  return currentUser;
}
