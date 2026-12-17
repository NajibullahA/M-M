import { z } from "zod";

import { parseEuroCents } from "@/lib/admin/money";
import { freeTextSchema } from "@/lib/validation";

export const categoryNameSchema = freeTextSchema(120).pipe(z.string().min(1));

const idSchema = z.string().uuid();

export const optionGroupInputSchema = z
  .object({
    itemId: idSchema,
    groupId: idSchema.nullable(),
    name: freeTextSchema(120).pipe(z.string().min(1)),
    minSelect: z.number().int().min(0).max(99),
    maxSelect: z.number().int().min(1).max(99),
    requiredIfOptionId: idSchema.nullable(),
  })
  .refine((value) => value.minSelect <= value.maxSelect);

export const optionInputSchema = z
  .object({
    groupId: idSchema,
    optionId: idSchema.nullable(),
    name: freeTextSchema(120).pipe(z.string().min(1)),
    price: z.string().max(30),
    deposit: z.string().max(30),
    isAvailable: z.boolean(),
    isDefault: z.boolean(),
  })
  .superRefine((value, context) => {
    for (const field of ["price", "deposit"] as const) {
      const cents = parseEuroCents(value[field]);
      if (cents === null || cents > 100_000_000)
        context.addIssue({
          code: "custom",
          path: [field],
          message: "Bitte gib einen gültigen Betrag ein.",
        });
    }
  });

export type MenuActionResult = {
  ok: boolean;
  message?: string;
  id?: string;
};

export const initialMenuActionResult: MenuActionResult = { ok: true };
