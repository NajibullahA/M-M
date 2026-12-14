import type { Metadata } from "next";
import { Suspense } from "react";

import { LoginForm } from "@/components/auth/auth-forms";
import { AuthShell } from "@/components/auth/auth-shell";
import { de } from "@/messages/de";

export const metadata: Metadata = { title: de.auth.login.title };

export default function LoginPage() {
  return (
    <AuthShell
      title={de.auth.login.title}
      description={de.auth.login.description}
    >
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
