import { z } from "zod";

import {
  freeTextSchema,
  postalCodeValueSchema,
  quantityValueSchema,
} from "@/lib/validation";

export const cartLineSchema = z.object({
  lineId: z.string().uuid(),
  itemId: z.string().uuid(),
  optionIds: z.array(z.string().uuid()).max(50),
  quantity: quantityValueSchema,
  note: freeTextSchema(300),
});

export const cartRequestSchema = z.object({
  locationId: z.string().uuid(),
  type: z.enum(["pickup", "delivery"]),
  postalCode: z.union([z.literal(""), postalCodeValueSchema]).optional(),
  lines: z.array(cartLineSchema).min(1).max(50),
});

export type CartLine = z.infer<typeof cartLineSchema>;
export type CartRequest = z.infer<typeof cartRequestSchema>;
