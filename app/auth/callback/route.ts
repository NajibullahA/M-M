import { NextResponse } from "next/server";

import { isSafeRedirectPath } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";

const otpTypes = [
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
] as const;

function isOtpType(value: string | null): value is (typeof otpTypes)[number] {
  return otpTypes.some((type) => type === value);
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  const rawNext = url.searchParams.get("next");
  const next = isSafeRedirectPath(rawNext) ? rawNext! : "/account";
  const supabase = await createClient();

  const result = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash && isOtpType(type)
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
      : { error: new Error("Missing authentication token") };

  if (result.error) {
    return NextResponse.redirect(
      new URL("/login?error=auth-callback", url.origin),
    );
  }

  return NextResponse.redirect(new URL(next, url.origin));
}
