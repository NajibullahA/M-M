"use client";

import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { passwordRules } from "@/lib/validation";
import { de } from "@/messages/de";

type PasswordFieldProps = {
  error?: string;
  label: string;
  name: string;
  checklist?: boolean;
  onValueChange?: (value: string) => void;
};

export function PasswordField({
  checklist = false,
  error,
  label,
  name,
  onValueChange,
}: PasswordFieldProps) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const [value, setValue] = useState("");
  const messageId = `${id}-message`;

  return (
    <div className="grid gap-2">
      <label className="text-charcoal text-sm font-bold" htmlFor={id}>
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={shown ? "text" : "password"}
          value={value}
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          required
          aria-invalid={Boolean(error)}
          aria-describedby={error || checklist ? messageId : undefined}
          onChange={(event) => {
            setValue(event.target.value);
            onValueChange?.(event.target.value);
          }}
          className={cn(
            "border-charcoal/20 text-charcoal focus:border-ember focus:ring-ember/15 min-h-12 w-full rounded-xl border-2 bg-white py-2 pr-24 pl-4 transition outline-none focus:ring-4",
            error && "border-ember",
          )}
        />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="absolute top-1/2 right-2 -translate-y-1/2"
          aria-pressed={shown}
          onClick={() => setShown((current) => !current)}
        >
          {shown ? de.auth.password.hide : de.auth.password.show}
        </Button>
      </div>
      {error ? (
        <p id={messageId} className="text-ember-dark text-sm" role="alert">
          {error}
        </p>
      ) : checklist ? (
        <ul id={messageId} className="grid gap-1 text-xs">
          {passwordRules(value).map((rule) => (
            <li
              key={rule.key}
              className={rule.valid ? "text-leaf" : "text-charcoal/65"}
            >
              <span aria-hidden="true">{rule.valid ? "✓" : "○"}</span>{" "}
              {rule.label}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
