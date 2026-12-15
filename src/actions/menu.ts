"use server";

import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

const priceRequestSchema = z.object({
  locationId: z.string().uuid(),
  itemId: z.string().uuid(),
  quantity: z.number().int().min(1).max(20),
  selections: z.record(z.string().uuid(), z.array(z.string().uuid())),
  strict: z.boolean().default(true),
});

type PriceResult =
  | {
      ok: true;
      subtotalCents: number;
      depositCents: number;
      totalCents: number;
    }
  | { ok: false; reason: "invalid" | "unavailable" };

export async function calculateMenuItemPrice(
  input: z.input<typeof priceRequestSchema>,
): Promise<PriceResult> {
  const parsed = priceRequestSchema.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };

  const { itemId, locationId, quantity, selections, strict } = parsed.data;
  const supabase = await createClient();
  const { data: item, error } = await supabase
    .from("menu_items")
    .select(
      `
        price_cents,
        deposit_cents,
        is_available,
        option_groups (
          id,
          min_select,
          max_select,
          required_if_option_id,
          options:options!options_group_id_fkey (
            id,
            price_delta_cents,
            deposit_cents,
            is_available
          )
        )
      `,
    )
    .eq("id", itemId)
    .eq("location_id", locationId)
    .maybeSingle();

  if (error || !item) return { ok: false, reason: "invalid" };
  if (!item.is_available) return { ok: false, reason: "unavailable" };

  const groupIds = new Set(item.option_groups.map((group) => group.id));
  if (Object.keys(selections).some((groupId) => !groupIds.has(groupId))) {
    return { ok: false, reason: "invalid" };
  }

  const allSelectedIds = new Set(Object.values(selections).flat());
  let unitPriceCents = item.price_cents;
  let unitDepositCents = item.deposit_cents;
  for (const group of item.option_groups) {
    const selectedIds = selections[group.id] ?? [];
    const uniqueIds = new Set(selectedIds);
    const isActive =
      group.required_if_option_id === null ||
      allSelectedIds.has(group.required_if_option_id);

    if (!isActive) {
      if (uniqueIds.size > 0) return { ok: false, reason: "invalid" };
      continue;
    }

    if (
      uniqueIds.size !== selectedIds.length ||
      (strict && uniqueIds.size < group.min_select) ||
      uniqueIds.size > group.max_select
    ) {
      return { ok: false, reason: "invalid" };
    }

    const options = new Map(group.options.map((option) => [option.id, option]));
    for (const optionId of uniqueIds) {
      const option = options.get(optionId);
      if (!option?.is_available) {
        return { ok: false, reason: "unavailable" };
      }
      unitPriceCents += option.price_delta_cents;
      unitDepositCents += option.deposit_cents;
    }
  }

  const subtotalCents = unitPriceCents * quantity;
  const depositCents = unitDepositCents * quantity;
  return {
    ok: true,
    subtotalCents,
    depositCents,
    totalCents: subtotalCents + depositCents,
  };
}
