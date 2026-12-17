import { z } from "zod";

import {
  emailValueSchema,
  nameValueSchema,
  passwordValueSchema,
} from "@/lib/validation";
import { de } from "@/messages/de";

const email = emailValueSchema;

export const loginSchema = z.object({
  email,
  password: z.string().min(1, de.auth.errors.passwordRequired),
  next: z.string().optional(),
});

export const emailSchema = z.object({ email });

export const registerSchema = z
  .object({
    fullName: nameValueSchema,
    email,
    password: passwordValueSchema,
    confirmPassword: z.string().min(1, de.auth.errors.passwordRequired),
  })
  .refine(({ password, confirmPassword }) => password === confirmPassword, {
    message: de.auth.errors.passwordMismatch,
    path: ["confirmPassword"],
  });

export const resetPasswordSchema = z
  .object({
    password: passwordValueSchema,
    confirmPassword: z.string().min(1, de.auth.errors.passwordRequired),
  })
  .refine(({ password, confirmPassword }) => password === confirmPassword, {
    message: de.auth.errors.passwordMismatch,
    path: ["confirmPassword"],
  });
