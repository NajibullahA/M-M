import "server-only";

import type { User } from "@supabase/supabase-js";

import { createClient } from "@/lib/supabase/server";
import type { Enums, Tables } from "@/types/database.types";

export type CurrentUser = {
  user: User;
  profile: Tables<"profiles">;
  role: Enums<"user_role">;
  accessibleLocationIds: string[];
};

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) return null;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) return null;

  let accessibleLocationIds: string[] = [];

  if (profile.role === "owner") {
    const { data } = await supabase.from("locations").select("id");
    accessibleLocationIds = data?.map(({ id }) => id) ?? [];
  } else if (profile.role === "manager") {
    const { data } = await supabase
      .from("location_staff")
      .select("location_id")
      .eq("user_id", user.id);
    accessibleLocationIds = data?.map(({ location_id }) => location_id) ?? [];
  }

  return {
    user,
    profile,
    role: profile.role,
    accessibleLocationIds,
  };
}
