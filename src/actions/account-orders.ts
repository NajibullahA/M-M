"use server";

import { randomUUID } from "node:crypto";

import { z } from "zod";

import { requireAccountUser } from "@/lib/account/context";
import { parseOrderOptions } from "@/lib/orders/snapshots";
import { priceCartFromDatabase } from "@/lib/pricing/price-cart";
import { createAdminClient } from "@/lib/supabase/admin";

const orderIdSchema = z.string().uuid();

export type ReorderNotice =
  | { code: "item_unavailable"; item: string }
  | { code: "option_unavailable"; item: string; option: string }
  | { code: "invalid_configuration"; item: string };

export async function prepareReorderAction(input: unknown) {
  const parsed = orderIdSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, code: "invalid" as const };
  const currentUser = await requireAccountUser();
  const admin = createAdminClient();
  const { data: order, error } = await admin
    .from("orders")
    .select(
      "id,location_id,type,locations!orders_location_id_fkey(slug),order_items(id,menu_item_id,name_snapshot,note,quantity,options_snapshot)",
    )
    .eq("id", parsed.data)
    .eq("user_id", currentUser.user.id)
    .maybeSingle();
  if (error || !order)
    return { ok: false as const, code: "not_found" as const };

  const snapshots = order.order_items.map((item) => ({
    item,
    options: parseOrderOptions(item.options_snapshot),
  }));
  const optionIds = [
    ...new Set(
      snapshots.flatMap(({ options }) =>
        options.flatMap((option) =>
          option.id && z.string().uuid().safeParse(option.id).success
            ? [option.id]
            : [],
        ),
      ),
    ),
  ];
  const availableOptionIds = new Set<string>();
  if (optionIds.length > 0) {
    const { data: options, error: optionsError } = await admin
      .from("options")
      .select("id")
      .in("id", optionIds)
      .eq("is_available", true);
    if (optionsError) return { ok: false as const, code: "failed" as const };
    for (const option of options) availableOptionIds.add(option.id);
  }

  const notices: ReorderNotice[] = [];
  const lines: Array<{
    lineId: string;
    itemId: string;
    optionIds: string[];
    quantity: number;
    note: string;
  }> = [];

  for (const { item, options } of snapshots) {
    if (!item.menu_item_id) {
      notices.push({ code: "item_unavailable", item: item.name_snapshot });
      continue;
    }
    const keptOptionIds = options.flatMap((option) => {
      if (option.id && availableOptionIds.has(option.id)) return [option.id];
      notices.push({
        code: "option_unavailable",
        item: item.name_snapshot,
        option: option.name,
      });
      return [];
    });
    try {
      await priceCartFromDatabase({
        locationId: order.location_id,
        input: {
          type: order.type,
          mode: "reorder",
          lines: [
            {
              itemId: item.menu_item_id,
              optionIds: keptOptionIds,
              quantity: item.quantity,
              note: item.note ?? "",
            },
          ],
        },
      });
      lines.push({
        lineId: randomUUID(),
        itemId: item.menu_item_id,
        optionIds: keptOptionIds,
        quantity: item.quantity,
        note: item.note ?? "",
      });
    } catch {
      notices.push({
        code:
          keptOptionIds.length === options.length
            ? "item_unavailable"
            : "invalid_configuration",
        item: item.name_snapshot,
      });
    }
  }

  return {
    ok: true as const,
    locationSlug: order.locations?.slug ?? "",
    cart: lines.length
      ? { locationId: order.location_id, type: order.type, lines }
      : null,
    notices,
  };
}
