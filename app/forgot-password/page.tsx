import type { Metadata } from "next";

import { ForgotPasswordForm } from "@/components/auth/auth-forms";
import { AuthShell } from "@/components/auth/auth-shell";
import { de } from "@/messages/de";

export const metadata: Metadata = { title: de.auth.forgotPassword.title };

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title={de.auth.forgotPassword.title}
      description={de.auth.forgotPassword.description}
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
