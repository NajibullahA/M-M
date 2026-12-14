"use server";

import { redirect } from "next/navigation";

import type { AuthActionState } from "@/lib/auth/action-state";
import { isSafeRedirectPath } from "@/lib/auth/guards";
import {
  emailSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/lib/auth/schemas";
import { createClient } from "@/lib/supabase/server";
import { de } from "@/messages/de";
import { siteConfig } from "@/config/site";

function fields(formData: FormData) {
  return Object.fromEntries(formData.entries());
}

function validationError(error: {
  flatten: () => { fieldErrors: Record<string, string[]> };
}): AuthActionState {
  return {
    status: "error",
    fieldErrors: error.flatten().fieldErrors,
  };
}

function authErrorMessage(code?: string) {
  if (code === "invalid_credentials") return de.auth.errors.invalidCredentials;
  if (code === "email_not_confirmed") return de.auth.errors.emailNotConfirmed;
  if (code === "user_already_exists")
    return de.auth.errors.emailAlreadyRegistered;
  if (
    code === "over_email_send_rate_limit" ||
    code === "over_request_rate_limit"
  ) {
    return de.auth.errors.tryLater;
  }
  return de.auth.errors.generic;
}

function callbackUrl(next: string) {
  const url = new URL("/auth/callback", siteConfig.url);
  url.searchParams.set("next", next);
  return url.toString();
}

export async function loginAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const result = loginSchema.safeParse(fields(formData));
  if (!result.success) return validationError(result.error);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: result.data.email,
    password: result.data.password,
  });

  if (error) return { status: "error", message: authErrorMessage(error.code) };

  const next = isSafeRedirectPath(result.data.next)
    ? result.data.next!
    : "/account";
  redirect(next);
}

export async function magicLinkAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const result = emailSchema.safeParse(fields(formData));
  if (!result.success) return validationError(result.error);

  const rawNext = formData.get("next");
  const next =
    typeof rawNext === "string" && isSafeRedirectPath(rawNext)
      ? rawNext
      : "/account";
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: result.data.email,
    options: {
      emailRedirectTo: callbackUrl(next),
      shouldCreateUser: false,
    },
  });

  if (error) return { status: "error", message: authErrorMessage(error.code) };
  return { status: "success", message: de.auth.status.magicLinkSent };
}

export async function registerAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const result = registerSchema.safeParse(fields(formData));
  if (!result.success) return validationError(result.error);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: result.data.email,
    password: result.data.password,
    options: {
      data: { full_name: result.data.fullName },
      emailRedirectTo: callbackUrl("/account"),
    },
  });

  if (error) return { status: "error", message: authErrorMessage(error.code) };
  if (data.session) redirect("/account");

  return { status: "success", message: de.auth.status.registrationSent };
}

export async function forgotPasswordAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const result = emailSchema.safeParse(fields(formData));
  if (!result.success) return validationError(result.error);

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(
    result.data.email,
    {
      redirectTo: callbackUrl("/reset-password"),
    },
  );

  if (error?.code === "over_email_send_rate_limit") {
    return { status: "error", message: de.auth.errors.tryLater };
  }

  return { status: "success", message: de.auth.status.resetSent };
}

export async function resetPasswordAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const result = resetPasswordSchema.safeParse(fields(formData));
  if (!result.success) return validationError(result.error);

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password: result.data.password,
  });

  if (error) return { status: "error", message: de.auth.errors.resetSession };

  await supabase.auth.signOut();
  redirect("/login?message=password-updated");
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
