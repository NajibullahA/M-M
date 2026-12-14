import { z } from "zod";

import { de } from "@/messages/de";

const email = z
  .string()
  .trim()
  .min(1, de.auth.errors.emailRequired)
  .email(de.auth.errors.emailInvalid);

export const loginSchema = z.object({
  email,
  password: z.string().min(1, de.auth.errors.passwordRequired),
  next: z.string().optional(),
});

export const emailSchema = z.object({ email });

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, de.auth.errors.nameShort),
    email,
    password: z.string().min(8, de.auth.errors.passwordShort),
    confirmPassword: z.string().min(1, de.auth.errors.passwordRequired),
  })
  .refine(({ password, confirmPassword }) => password === confirmPassword, {
    message: de.auth.errors.passwordMismatch,
    path: ["confirmPassword"],
  });

export const resetPasswordSchema = z
  .object({
    password: z.string().min(8, de.auth.errors.passwordShort),
    confirmPassword: z.string().min(1, de.auth.errors.passwordRequired),
  })
  .refine(({ password, confirmPassword }) => password === confirmPassword, {
    message: de.auth.errors.passwordMismatch,
    path: ["confirmPassword"],
  });
