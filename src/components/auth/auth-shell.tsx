import type { ReactNode } from "react";

import { Logo } from "@/components/logo";

type AuthShellProps = {
  children: ReactNode;
  description: string;
  title: string;
};

export function AuthShell({ children, description, title }: AuthShellProps) {
  return (
    <main id="main-content" className="relative flex-1 py-12 sm:py-20">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_20%_10%,rgba(246,196,83,0.22),transparent_35%)]" />
      <div className="site-container grid max-w-md gap-8">
        <div className="text-center">
          <div className="flex justify-center">
            <Logo />
          </div>
          <h1 className="font-display mt-8 text-5xl leading-none sm:text-6xl">
            {title}
          </h1>
          <p className="text-charcoal/65 mt-3 text-sm leading-6">
            {description}
          </p>
        </div>
        <div className="border-charcoal/10 rounded-[1.75rem] border bg-white p-6 shadow-[0_18px_50px_rgba(34,30,27,0.08)] sm:p-8">
          {children}
        </div>
      </div>
    </main>
  );
}
