import type { Metadata } from "next";

import { ResetPasswordForm } from "@/components/auth/auth-forms";
import { AuthShell } from "@/components/auth/auth-shell";
import { de } from "@/messages/de";

export const metadata: Metadata = { title: de.auth.resetPassword.title };

export default function ResetPasswordPage() {
  return (
    <AuthShell
      title={de.auth.resetPassword.title}
      description={de.auth.resetPassword.description}
    >
      <ResetPasswordForm />
    </AuthShell>
  );
}
