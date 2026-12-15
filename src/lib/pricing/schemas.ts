import { z } from "zod";

export const cartLineSchema = z.object({
  lineId: z.string().uuid(),
  itemId: z.string().uuid(),
  optionIds: z.array(z.string().uuid()).max(50),
  quantity: z.number().int().min(1).max(20),
  note: z.string().trim().max(500),
});

export const cartRequestSchema = z.object({
  locationId: z.string().uuid(),
  type: z.enum(["pickup", "delivery"]),
  postalCode: z.string().trim().max(10).optional(),
  lines: z.array(cartLineSchema).min(1).max(50),
});

export type CartLine = z.infer<typeof cartLineSchema>;
export type CartRequest = z.infer<typeof cartRequestSchema>;
