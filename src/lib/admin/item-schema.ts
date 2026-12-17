import { z } from "zod";

import { ALLERGEN_LEGEND } from "@/config/allergens";
import {
  centsValueSchema,
  freeTextSchema,
  itemNumberValueSchema,
} from "@/lib/validation";

const allergenSchema = z.enum(
  Object.keys(ALLERGEN_LEGEND) as [
    keyof typeof ALLERGEN_LEGEND,
    ...(keyof typeof ALLERGEN_LEGEND)[],
  ],
);

export const itemSchema = z.object({
  locationId: z.string().uuid(),
  categoryId: z.string().uuid(),
  name: freeTextSchema(160).pipe(z.string().min(1)),
  itemNumber: itemNumberValueSchema.nullable(),
  description: freeTextSchema(500).nullable(),
  priceCents: centsValueSchema,
  depositCents: centsValueSchema,
  allergens: z.array(allergenSchema).max(9),
  isAvailable: z.boolean(),
  removeImage: z.boolean(),
});
