import type { Metadata } from "next";

import { RegisterForm } from "@/components/auth/auth-forms";
import { AuthShell } from "@/components/auth/auth-shell";
import { de } from "@/messages/de";

export const metadata: Metadata = { title: de.auth.register.title };

export default function RegisterPage() {
  return (
    <AuthShell
      title={de.auth.register.title}
      description={de.auth.register.description}
    >
      <RegisterForm />
    </AuthShell>
  );
}
