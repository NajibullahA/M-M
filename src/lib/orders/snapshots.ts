import { z } from "zod";

import type { Json } from "@/types/database.types";

export type OrderOptionSnapshot = {
  id?: string;
  name: string;
  groupId?: string;
  groupName?: string;
  priceDeltaCents?: number;
  depositCents?: number;
};

const optionSchema = z.object({
  id: z.string().optional(),
  name: z.string(),
  groupId: z.string().optional(),
  groupName: z.string().optional(),
  priceDeltaCents: z.number().int().optional(),
  depositCents: z.number().int().optional(),
});

export function parseOrderOptions(value: Json): OrderOptionSnapshot[] {
  const parsed = z.array(optionSchema).safeParse(value);
  return parsed.success ? parsed.data : [];
}
