import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { canAccessRoute, getRouteAccess } from "@/lib/auth/guards";
import { getSupabaseEnv } from "@/lib/supabase/env";
import type { Enums, Database } from "@/types/database.types";

function copySessionState(source: NextResponse, target: NextResponse) {
  source.cookies.getAll().forEach((cookie) => target.cookies.set(cookie));

  for (const header of ["cache-control", "expires", "pragma"]) {
    const value = source.headers.get(header);
    if (value) target.headers.set(header, value);
  }

  return target;
}

function loginRedirect(
  request: NextRequest,
  response: NextResponse,
  denied = false,
) {
  const url = request.nextUrl.clone();
  const next = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  url.pathname = "/login";
  url.search = "";
  url.searchParams.set("next", next);
  if (denied) url.searchParams.set("error", "not-authorized");
  return copySessionState(response, NextResponse.redirect(url));
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });
  const { url, anonKey } = getSupabaseEnv();
  const supabase = createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
        Object.entries(headers).forEach(([name, value]) => {
          supabaseResponse.headers.set(name, value);
        });
      },
    },
  });

  // Keep this verification directly after client creation so refresh cookies stay in sync.
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  const access = getRouteAccess(request.nextUrl.pathname);

  if (access === "public") return supabaseResponse;
  if (!userId) return loginRedirect(request, supabaseResponse);
  if (access === "authenticated") return supabaseResponse;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();
  const role = profile?.role as Enums<"user_role"> | undefined;

  if (!role || !canAccessRoute(access, { role })) {
    return loginRedirect(request, supabaseResponse, true);
  }

  return supabaseResponse;
}
