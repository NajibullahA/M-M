"use client";

import { useId, type InputHTMLAttributes } from "react";

import { cn } from "@/lib/cn";

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
  error?: string;
};

export function Input({
  className,
  error,
  hint,
  id,
  label,
  ...props
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}-message`;

  return (
    <div className="grid gap-2">
      <label className="text-charcoal text-sm font-bold" htmlFor={inputId}>
        {label}
      </label>
      <input
        id={inputId}
        aria-describedby={hint || error ? messageId : undefined}
        aria-invalid={Boolean(error)}
        className={cn(
          "border-charcoal/20 text-charcoal placeholder:text-charcoal/45 focus:border-ember focus:ring-ember/15 min-h-12 w-full rounded-xl border-2 bg-white px-4 transition outline-none focus:ring-4 disabled:cursor-not-allowed disabled:opacity-60",
          error && "border-ember",
          className,
        )}
        {...props}
      />
      {(error || hint) && (
        <p
          id={messageId}
          className={cn("text-charcoal/65 text-sm", error && "text-ember-dark")}
        >
          {error ?? hint}
        </p>
      )}
    </div>
  );
}
