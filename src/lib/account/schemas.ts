import { z } from "zod";

import {
  cityValueSchema,
  freeTextSchema,
  nameValueSchema,
  phoneValueSchema,
  postalCodeValueSchema,
  streetValueSchema,
} from "@/lib/validation";

export const profileSchema = z.object({
  fullName: nameValueSchema,
  phone: phoneValueSchema,
});

export const addressSchema = z.object({
  id: z.union([z.literal(""), z.string().uuid()]).optional(),
  label: freeTextSchema(60).pipe(
    z.string().min(1, "Bitte gib eine Bezeichnung ein."),
  ),
  fullName: nameValueSchema,
  addressLine1: streetValueSchema,
  addressLine2: freeTextSchema(120).optional(),
  postalCode: postalCodeValueSchema,
  city: cityValueSchema,
  isDefault: z.boolean(),
});
