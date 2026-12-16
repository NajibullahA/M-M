export type PricingOption = {
  id: string;
  name: string;
  priceDeltaCents: number;
  depositCents: number;
  isAvailable: boolean;
};

export type PricingGroup = {
  id: string;
  name: string;
  minSelect: number;
  maxSelect: number;
  requiredIfOptionId: string | null;
  options: PricingOption[];
};

export type PricingItem = {
  id: string;
  itemNumber: string | null;
  name: string;
  priceCents: number;
  depositCents: number;
  isAvailable: boolean;
  groups: PricingGroup[];
};

export type PricingLocation = {
  acceptsOrders: boolean;
  isOpen: boolean;
  pickupEnabled: boolean;
  deliveryEnabled: boolean;
  minOrderCents: number;
  deliveryFeeCents: number;
};

export type PricingZone = {
  postalCode: string;
  minOrderCents: number | null;
};

export type PricingLineInput = {
  itemId: string;
  optionIds: string[];
  quantity: number;
  note: string;
};

export type PricingInput = {
  type: "pickup" | "delivery";
  postalCode?: string;
  lines: PricingLineInput[];
  mode?: "order" | "configuration" | "preview" | "reorder";
};

export class PricingError extends Error {
  constructor(
    public readonly code:
      | "branch_closed"
      | "orders_paused"
      | "fulfillment_unavailable"
      | "delivery_postal_required"
      | "outside_delivery_zone"
      | "item_unavailable"
      | "option_unavailable"
      | "invalid_selection"
      | "minimum_order"
      | "empty_cart",
    public readonly minimumCents?: number,
  ) {
    super(code);
  }
}

export function calculateOrderPrice(
  input: PricingInput,
  catalog: {
    location: PricingLocation;
    zones: PricingZone[];
    items: PricingItem[];
  },
) {
  const enforceSelections = input.mode !== "configuration";
  const enforceOperationalRules =
    input.mode === undefined || input.mode === "order";
  const validateFulfillment = input.mode !== "reorder";
  if (input.lines.length === 0) throw new PricingError("empty_cart");
  if (enforceOperationalRules && !catalog.location.acceptsOrders)
    throw new PricingError("orders_paused");
  if (enforceOperationalRules && !catalog.location.isOpen)
    throw new PricingError("branch_closed");
  if (
    validateFulfillment &&
    input.type === "pickup" &&
    !catalog.location.pickupEnabled
  )
    throw new PricingError("fulfillment_unavailable");
  if (
    validateFulfillment &&
    input.type === "delivery" &&
    !catalog.location.deliveryEnabled
  )
    throw new PricingError("fulfillment_unavailable");

  let zone: PricingZone | undefined;
  if (
    validateFulfillment &&
    input.type === "delivery" &&
    catalog.zones.length > 0
  ) {
    if (!input.postalCode) throw new PricingError("delivery_postal_required");
    zone = catalog.zones.find((entry) => entry.postalCode === input.postalCode);
    if (!zone) throw new PricingError("outside_delivery_zone");
  }

  const itemMap = new Map(catalog.items.map((item) => [item.id, item]));
  const lines = input.lines.map((line) => {
    const item = itemMap.get(line.itemId);
    if (!item?.isAvailable) throw new PricingError("item_unavailable");
    if (
      !Number.isInteger(line.quantity) ||
      line.quantity < 1 ||
      line.quantity > 20
    )
      throw new PricingError("invalid_selection");

    const selectedIds = new Set(line.optionIds);
    if (selectedIds.size !== line.optionIds.length)
      throw new PricingError("invalid_selection");
    const optionsById = new Map(
      item.groups.flatMap((group) =>
        group.options.map((option) => [option.id, { option, group }] as const),
      ),
    );
    const selectedOptions: Array<{
      option: PricingOption;
      group: PricingGroup;
    }> = [];

    for (const optionId of selectedIds) {
      const entry = optionsById.get(optionId);
      if (!entry) throw new PricingError("invalid_selection");
      if (!entry.option.isAvailable)
        throw new PricingError("option_unavailable");
      selectedOptions.push(entry);
    }

    for (const group of item.groups) {
      const isVisible =
        group.requiredIfOptionId === null ||
        selectedIds.has(group.requiredIfOptionId);
      const count = group.options.filter((option) =>
        selectedIds.has(option.id),
      ).length;
      if (!isVisible && count > 0) throw new PricingError("invalid_selection");
      if (
        isVisible &&
        (count > group.maxSelect ||
          (enforceSelections && count < group.minSelect))
      )
        throw new PricingError("invalid_selection");
    }

    const unitPriceCents = selectedOptions.reduce(
      (sum, { option }) => sum + option.priceDeltaCents,
      item.priceCents,
    );
    const unitDepositCents = selectedOptions.reduce(
      (sum, { option }) => sum + option.depositCents,
      item.depositCents,
    );
    return {
      itemId: item.id,
      itemNumber: item.itemNumber,
      name: item.name,
      note: line.note,
      quantity: line.quantity,
      unitPriceCents,
      unitDepositCents,
      lineSubtotalCents: unitPriceCents * line.quantity,
      lineDepositCents: unitDepositCents * line.quantity,
      options: selectedOptions.map(({ option, group }) => ({
        id: option.id,
        name: option.name,
        groupId: group.id,
        groupName: group.name,
        priceDeltaCents: option.priceDeltaCents,
        depositCents: option.depositCents,
      })),
    };
  });

  const subtotalCents = lines.reduce(
    (sum, line) => sum + line.lineSubtotalCents,
    0,
  );
  const depositCents = lines.reduce(
    (sum, line) => sum + line.lineDepositCents,
    0,
  );
  const minimumCents = zone?.minOrderCents ?? catalog.location.minOrderCents;
  if (enforceOperationalRules && subtotalCents < minimumCents)
    throw new PricingError("minimum_order", minimumCents);
  const deliveryFeeCents =
    input.type === "delivery" ? catalog.location.deliveryFeeCents : 0;

  return {
    lines,
    subtotalCents,
    depositCents,
    deliveryFeeCents,
    totalCents: subtotalCents + depositCents + deliveryFeeCents,
  };
}
