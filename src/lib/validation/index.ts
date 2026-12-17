import { parsePhoneNumberFromString } from "libphonenumber-js";
import { z } from "zod";

import { de } from "../../messages/de";

const controlCharacters = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function sanitizeText(value: string) {
  return value.replace(controlCharacters, "").trim();
}

export const emailValueSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, de.validation.required)
  .max(254, de.validation.email)
  .email(de.validation.email);

export const nameValueSchema = z
  .string()
  .transform(sanitizeText)
  .pipe(
    z
      .string()
      .min(2, de.validation.name)
      .max(80, de.validation.name)
      .regex(/^[\p{L}\p{M}]+(?:[\s'’\-][\p{L}\p{M}]+)*$/u, de.validation.name),
  );

export const phoneValueSchema = z
  .string()
  .transform(sanitizeText)
  .superRefine((value, context) => {
    if (/[A-Za-z]/.test(value)) {
      context.addIssue({ code: "custom", message: de.validation.phone });
      return;
    }
    const phone = parsePhoneNumberFromString(value, "DE");
    if (!phone?.isValid())
      context.addIssue({ code: "custom", message: de.validation.phone });
  })
  .transform((value) => parsePhoneNumberFromString(value, "DE")!.number);

export const optionalPhoneValueSchema = z
  .union([z.literal(""), phoneValueSchema])
  .transform((value) => value || null);

export const passwordValueSchema = z
  .string()
  .min(8, de.validation.passwordLength)
  .max(72, de.validation.passwordLength)
  .regex(/[a-z]/, de.validation.passwordLowercase)
  .regex(/[A-Z]/, de.validation.passwordUppercase)
  .regex(/[^\p{L}\p{N}]/u, de.validation.passwordSymbol);

export const postalCodeValueSchema = z
  .string()
  .trim()
  .regex(/^\d{5}$/, de.validation.postalCode);

export const streetValueSchema = z
  .string()
  .transform(sanitizeText)
  .pipe(
    z
      .string()
      .min(3, de.validation.street)
      .max(120, de.validation.street)
      .regex(/\d+[a-zA-Z]?\b/, de.validation.houseNumber),
  );

export const cityValueSchema = z
  .string()
  .transform(sanitizeText)
  .pipe(z.string().min(2, de.validation.city).max(80, de.validation.city));

export function freeTextSchema(maximum: number) {
  return z
    .string()
    .transform(sanitizeText)
    .pipe(z.string().max(maximum, de.validation.textTooLong));
}

export const quantityValueSchema = z
  .number()
  .int(de.validation.quantity)
  .min(1, de.validation.quantity)
  .max(99, de.validation.quantity);

export const centsValueSchema = z
  .number()
  .int(de.validation.money)
  .min(0, de.validation.money)
  .max(100_000_000, de.validation.money);

export const percentageValueSchema = z
  .number()
  .min(-100, de.validation.percentage)
  .max(1000, de.validation.percentage);

export const slugValueSchema = z
  .string()
  .trim()
  .min(2, de.validation.slug)
  .max(80, de.validation.slug)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, de.validation.slug);

export const itemNumberValueSchema = z
  .string()
  .trim()
  .max(30, de.validation.itemNumber)
  .regex(/^[A-Za-z0-9][A-Za-z0-9._\/-]*$/, de.validation.itemNumber);

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export const imageFileSchema = z
  .custom<File>(
    (value) => typeof File !== "undefined" && value instanceof File,
    de.validation.imageType,
  )
  .refine(
    (file) => IMAGE_TYPES.includes(file.type as (typeof IMAGE_TYPES)[number]),
    {
      message: de.validation.imageType,
    },
  )
  .refine((file) => file.size <= MAX_IMAGE_BYTES, {
    message: de.validation.imageSize,
  });

export type PasswordRule = {
  key: "length" | "lowercase" | "uppercase" | "symbol";
  valid: boolean;
  label: string;
};

export function passwordRules(value: string): PasswordRule[] {
  return [
    {
      key: "length",
      valid: value.length >= 8 && value.length <= 72,
      label: de.validation.passwordLength,
    },
    {
      key: "lowercase",
      valid: /[a-z]/.test(value),
      label: de.validation.passwordLowercase,
    },
    {
      key: "uppercase",
      valid: /[A-Z]/.test(value),
      label: de.validation.passwordUppercase,
    },
    {
      key: "symbol",
      valid: /[^\p{L}\p{N}]/u.test(value),
      label: de.validation.passwordSymbol,
    },
  ];
}
