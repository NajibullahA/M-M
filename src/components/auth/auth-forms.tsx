"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useState, type FormEvent } from "react";

import {
  forgotPasswordAction,
  loginAction,
  magicLinkAction,
  registerAction,
  resetPasswordAction,
} from "@/actions/auth";
import { AuthSubmitButton } from "@/components/auth/auth-submit-button";
import { PasswordField } from "@/components/auth/password-field";
import { Input } from "@/components/ui/input";
import {
  initialAuthActionState,
  type AuthActionState,
} from "@/lib/auth/action-state";
import { de } from "@/messages/de";
import {
  emailSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/lib/auth/schemas";

function clientErrors(
  event: FormEvent<HTMLFormElement>,
  schema:
    | typeof emailSchema
    | typeof loginSchema
    | typeof registerSchema
    | typeof resetPasswordSchema,
) {
  const form = event.currentTarget;
  const result = schema.safeParse(Object.fromEntries(new FormData(form)));
  if (result.success) return null;
  event.preventDefault();
  const errors = result.error.flatten().fieldErrors;
  const firstName = Object.keys(errors)[0];
  form.querySelector<HTMLElement>(`[name="${firstName}"]`)?.focus();
  return errors;
}

function fieldError(state: AuthActionState, name: string) {
  return state.fieldErrors?.[name]?.[0];
}

function ActionMessage({ state }: { state: AuthActionState }) {
  if (!state.message) return null;

  return (
    <p
      role={state.status === "error" ? "alert" : "status"}
      className={
        state.status === "error"
          ? "bg-ember/10 text-ember-dark rounded-xl p-3 text-sm font-bold"
          : "bg-leaf/10 text-leaf rounded-xl p-3 text-sm font-bold"
      }
    >
      {state.message}
    </p>
  );
}

export function LoginForm() {
  const searchParams = useSearchParams();
  const [loginState, loginFormAction] = useActionState(
    loginAction,
    initialAuthActionState,
  );
  const [magicState, magicFormAction] = useActionState(
    magicLinkAction,
    initialAuthActionState,
  );
  const next = searchParams.get("next") ?? "";
  const [loginErrors, setLoginErrors] = useState<Record<string, string[]>>({});
  const [magicErrors, setMagicErrors] = useState<Record<string, string[]>>({});
  const queryMessage =
    searchParams.get("message") === "password-updated"
      ? de.auth.status.passwordUpdated
      : searchParams.get("message") === "account-deleted"
        ? de.auth.status.accountDeleted
        : searchParams.get("error") === "not-authorized"
          ? de.auth.errors.unauthorized
          : searchParams.get("error") === "auth-callback"
            ? de.auth.errors.callback
            : undefined;

  return (
    <div className="grid gap-6">
      {queryMessage && (
        <p role="status" className="bg-sun/25 rounded-xl p-3 text-sm font-bold">
          {queryMessage}
        </p>
      )}

      <form
        action={loginFormAction}
        noValidate
        className="grid gap-4"
        onSubmit={(event) => {
          const errors = clientErrors(event, loginSchema);
          setLoginErrors(errors ?? {});
        }}
      >
        <input type="hidden" name="next" value={next} />
        <Input
          label={de.auth.fields.email}
          name="email"
          type="email"
          autoComplete="email"
          required
          error={loginErrors.email?.[0] ?? fieldError(loginState, "email")}
        />
        <Input
          label={de.auth.fields.password}
          name="password"
          type="password"
          autoComplete="current-password"
          required
          error={
            loginErrors.password?.[0] ?? fieldError(loginState, "password")
          }
        />
        <div className="text-right">
          <Link
            href="/forgot-password"
            className="text-ember focus-visible:outline-ember rounded-sm text-sm font-bold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            {de.auth.login.forgotPassword}
          </Link>
        </div>
        <ActionMessage state={loginState} />
        <AuthSubmitButton>{de.auth.login.submit}</AuthSubmitButton>
      </form>

      <div className="flex items-center gap-3" aria-hidden="true">
        <span className="bg-charcoal/10 h-px flex-1" />
        <span className="text-charcoal/45 text-xs font-bold tracking-wide uppercase">
          {de.auth.login.magicDivider}
        </span>
        <span className="bg-charcoal/10 h-px flex-1" />
      </div>

      <form
        action={magicFormAction}
        noValidate
        className="grid gap-4"
        onSubmit={(event) => {
          const errors = clientErrors(event, emailSchema);
          setMagicErrors(errors ?? {});
        }}
      >
        <input type="hidden" name="next" value={next} />
        <Input
          label={de.auth.fields.email}
          name="email"
          type="email"
          autoComplete="email"
          required
          error={magicErrors.email?.[0] ?? fieldError(magicState, "email")}
        />
        <ActionMessage state={magicState} />
        <AuthSubmitButton>{de.auth.login.magicSubmit}</AuthSubmitButton>
      </form>

      <p className="text-charcoal/65 text-center text-sm">
        {de.auth.login.noAccount}{" "}
        <Link
          href="/register"
          className="text-ember focus-visible:outline-ember rounded-sm font-bold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          {de.auth.login.registerLink}
        </Link>
      </p>
    </div>
  );
}

export function RegisterForm() {
  const [state, formAction] = useActionState(
    registerAction,
    initialAuthActionState,
  );
  const [localErrors, setLocalErrors] = useState<Record<string, string[]>>({});

  return (
    <form
      action={formAction}
      noValidate
      className="grid gap-4"
      onSubmit={(event) => {
        const errors = clientErrors(event, registerSchema);
        setLocalErrors(errors ?? {});
      }}
    >
      <Input
        label={de.auth.fields.fullName}
        name="fullName"
        autoComplete="name"
        required
        error={localErrors.fullName?.[0] ?? fieldError(state, "fullName")}
      />
      <Input
        label={de.auth.fields.email}
        name="email"
        type="email"
        autoComplete="email"
        required
        error={localErrors.email?.[0] ?? fieldError(state, "email")}
      />
      <PasswordField
        label={de.auth.fields.password}
        name="password"
        checklist
        error={localErrors.password?.[0] ?? fieldError(state, "password")}
      />
      <PasswordField
        label={de.auth.fields.confirmPassword}
        name="confirmPassword"
        error={
          localErrors.confirmPassword?.[0] ??
          fieldError(state, "confirmPassword")
        }
      />
      <ActionMessage state={state} />
      <AuthSubmitButton>{de.auth.register.submit}</AuthSubmitButton>
      <p className="text-charcoal/65 text-center text-sm">
        {de.auth.register.hasAccount}{" "}
        <Link className="text-ember font-bold hover:underline" href="/login">
          {de.auth.register.loginLink}
        </Link>
      </p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, formAction] = useActionState(
    forgotPasswordAction,
    initialAuthActionState,
  );
  const [localErrors, setLocalErrors] = useState<Record<string, string[]>>({});

  return (
    <form
      action={formAction}
      noValidate
      className="grid gap-4"
      onSubmit={(event) => {
        const errors = clientErrors(event, emailSchema);
        setLocalErrors(errors ?? {});
      }}
    >
      <Input
        label={de.auth.fields.email}
        name="email"
        type="email"
        autoComplete="email"
        required
        error={localErrors.email?.[0] ?? fieldError(state, "email")}
      />
      <ActionMessage state={state} />
      <AuthSubmitButton>{de.auth.forgotPassword.submit}</AuthSubmitButton>
      <Link
        className="text-ember text-center text-sm font-bold hover:underline"
        href="/login"
      >
        {de.auth.forgotPassword.back}
      </Link>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, formAction] = useActionState(
    resetPasswordAction,
    initialAuthActionState,
  );
  const [localErrors, setLocalErrors] = useState<Record<string, string[]>>({});

  return (
    <form
      action={formAction}
      noValidate
      className="grid gap-4"
      onSubmit={(event) => {
        const errors = clientErrors(event, resetPasswordSchema);
        setLocalErrors(errors ?? {});
      }}
    >
      <PasswordField
        label={de.auth.fields.newPassword}
        name="password"
        checklist
        error={localErrors.password?.[0] ?? fieldError(state, "password")}
      />
      <PasswordField
        label={de.auth.fields.confirmPassword}
        name="confirmPassword"
        error={
          localErrors.confirmPassword?.[0] ??
          fieldError(state, "confirmPassword")
        }
      />
      <ActionMessage state={state} />
      <AuthSubmitButton>{de.auth.resetPassword.submit}</AuthSubmitButton>
    </form>
  );
}
