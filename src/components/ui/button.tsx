import type { ButtonHTMLAttributes } from "react";

import { cn } from "@/lib/cn";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-ember text-white shadow-[0_6px_0_var(--color-ember-dark)] hover:-translate-y-0.5 hover:bg-ember-dark focus-visible:bg-ember-dark active:translate-y-1 active:bg-ember-dark active:shadow-none disabled:bg-ember-dark disabled:text-white disabled:shadow-none",
  secondary:
    "border-2 border-charcoal bg-cream text-charcoal shadow-[4px_4px_0_var(--color-charcoal)] hover:-translate-y-0.5 hover:bg-charcoal hover:text-cream focus-visible:bg-charcoal focus-visible:text-cream active:translate-y-0.5 active:bg-charcoal active:text-cream active:shadow-none disabled:bg-cream disabled:text-charcoal disabled:shadow-none",
  ghost: "text-charcoal hover:bg-charcoal/8",
  danger:
    "border-2 border-ember-dark bg-cream text-ember-dark hover:bg-ember-dark hover:text-white focus-visible:bg-ember-dark focus-visible:text-white active:bg-ember-dark active:text-white disabled:bg-cream disabled:text-ember-dark",
};

const sizes: Record<ButtonSize, string> = {
  sm: "min-h-10 px-4 text-sm",
  md: "min-h-12 px-5 text-sm",
  lg: "min-h-14 px-7 text-base",
};

export function buttonClassName({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-full font-extrabold tracking-wide transition focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ember disabled:cursor-not-allowed",
    variants[variant],
    sizes[size],
    className,
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

export function Button({
  className,
  variant,
  size,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClassName({ variant, size, className })}
      {...props}
    />
  );
}
