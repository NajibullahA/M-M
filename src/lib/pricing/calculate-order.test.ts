import { describe, expect, it } from "vitest";

import {
  calculateOrderPrice,
  PricingError,
  type PricingItem,
} from "./calculate-order";

const item: PricingItem = {
  id: "burger",
  itemNumber: "01",
  name: "Burger",
  priceCents: 1000,
  depositCents: 0,
  isAvailable: true,
  groups: [
    {
      id: "menu",
      name: "Menü?",
      minSelect: 1,
      maxSelect: 1,
      requiredIfOptionId: null,
      options: [
        {
          id: "burger-only",
          name: "Nur Burger",
          priceDeltaCents: 0,
          depositCents: 0,
          isAvailable: true,
        },
        {
          id: "as-menu",
          name: "Als Menü",
          priceDeltaCents: 500,
          depositCents: 0,
          isAvailable: true,
        },
      ],
    },
    {
      id: "drink",
      name: "Getränk",
      minSelect: 1,
      maxSelect: 1,
      requiredIfOptionId: "as-menu",
      options: [
        {
          id: "cola",
          name: "Cola",
          priceDeltaCents: 0,
          depositCents: 25,
          isAvailable: true,
        },
      ],
    },
  ],
};

const catalog = {
  location: {
    acceptsOrders: true,
    isOpen: true,
    pickupEnabled: true,
    deliveryEnabled: true,
    minOrderCents: 0,
    deliveryFeeCents: 300,
  },
  zones: [] as Array<{ postalCode: string; minOrderCents: number | null }>,
  items: [item],
};
const line = (optionIds: string[], quantity = 1) => ({
  itemId: "burger",
  optionIds,
  quantity,
  note: "",
});

function errorCode(run: () => unknown) {
  try {
    run();
  } catch (error) {
    return (error as PricingError).code;
  }
  return null;
}

describe("calculateOrderPrice", () => {
  it("enforces conditional groups and rejects hidden selections", () => {
    expect(
      errorCode(() =>
        calculateOrderPrice(
          { type: "pickup", lines: [line(["as-menu"])] },
          catalog,
        ),
      ),
    ).toBe("invalid_selection");
    expect(
      errorCode(() =>
        calculateOrderPrice(
          { type: "pickup", lines: [line(["burger-only", "cola"])] },
          catalog,
        ),
      ),
    ).toBe("invalid_selection");
  });

  it("calculates option deltas and deposits separately", () => {
    const result = calculateOrderPrice(
      { type: "pickup", lines: [line(["as-menu", "cola"], 2)] },
      catalog,
    );
    expect(result.subtotalCents).toBe(3000);
    expect(result.depositCents).toBe(50);
    expect(result.deliveryFeeCents).toBe(0);
    expect(result.totalCents).toBe(3050);
  });

  it("adds the flat delivery fee and accepts any postcode without zones", () => {
    const result = calculateOrderPrice(
      { type: "delivery", postalCode: "99999", lines: [line(["burger-only"])] },
      catalog,
    );
    expect(result.deliveryFeeCents).toBe(300);
    expect(result.totalCents).toBe(1300);
  });

  it("restricts delivery when zones exist", () => {
    const zoned = {
      ...catalog,
      zones: [{ postalCode: "44359", minOrderCents: null }],
    };
    expect(
      errorCode(() =>
        calculateOrderPrice(
          {
            type: "delivery",
            postalCode: "44135",
            lines: [line(["burger-only"])],
          },
          zoned,
        ),
      ),
    ).toBe("outside_delivery_zone");
    expect(
      calculateOrderPrice(
        {
          type: "delivery",
          postalCode: "44359",
          lines: [line(["burger-only"])],
        },
        zoned,
      ).totalCents,
    ).toBe(1300);
  });

  it("enforces the location or zone minimum on the subtotal", () => {
    const minimum = {
      ...catalog,
      location: { ...catalog.location, minOrderCents: 1500 },
    };
    expect(
      errorCode(() =>
        calculateOrderPrice(
          { type: "pickup", lines: [line(["burger-only"])] },
          minimum,
        ),
      ),
    ).toBe("minimum_order");
    const zoned = {
      ...catalog,
      zones: [{ postalCode: "44359", minOrderCents: 2000 }],
    };
    expect(
      errorCode(() =>
        calculateOrderPrice(
          {
            type: "delivery",
            postalCode: "44359",
            lines: [line(["burger-only"])],
          },
          zoned,
        ),
      ),
    ).toBe("minimum_order");
  });

  it("revalidates selections for reorders without requiring an open branch", () => {
    const unavailableLocation = {
      ...catalog,
      location: {
        ...catalog.location,
        acceptsOrders: false,
        isOpen: false,
        pickupEnabled: false,
        minOrderCents: 5000,
      },
    };
    expect(
      calculateOrderPrice(
        {
          type: "pickup",
          mode: "reorder",
          lines: [line(["as-menu", "cola"])],
        },
        unavailableLocation,
      ).subtotalCents,
    ).toBe(1500);
    expect(
      errorCode(() =>
        calculateOrderPrice(
          { type: "pickup", mode: "reorder", lines: [line(["as-menu"])] },
          unavailableLocation,
        ),
      ),
    ).toBe("invalid_selection");
  });

  it("prices a complete cart preview while keeping final order checks separate", () => {
    const closed = {
      ...catalog,
      location: {
        ...catalog.location,
        acceptsOrders: false,
        isOpen: false,
        minOrderCents: 5000,
      },
    };
    expect(
      calculateOrderPrice(
        {
          type: "pickup",
          mode: "preview",
          lines: [line(["burger-only"])],
        },
        closed,
      ).totalCents,
    ).toBe(1000);
    expect(
      errorCode(() =>
        calculateOrderPrice(
          { type: "pickup", mode: "preview", lines: [line(["as-menu"])] },
          closed,
        ),
      ),
    ).toBe("invalid_selection");
    expect(
      errorCode(() =>
        calculateOrderPrice(
          { type: "pickup", lines: [line(["burger-only"])] },
          closed,
        ),
      ),
    ).toBe("orders_paused");
  });
});
