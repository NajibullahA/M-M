import { describe, expect, it } from "vitest";

import {
  orderEmailIdempotencyKey,
  renderOrderEmail,
  type OrderEmailData,
} from "./order-email";

const order: OrderEmailData = {
  id: "11111111-1111-4111-8111-111111111111",
  orderNumber: "M-42",
  userId: null,
  guestToken: "secret-token",
  customerName: "Max <script>",
  customerEmail: "max@example.com",
  customerPhone: "0123",
  type: "delivery",
  deliveryAddress: "Teststraße 1, 44359 Dortmund",
  requestedTime: null,
  notes: null,
  cancellationReason: "Heute geschlossen",
  subtotalCents: 1500,
  depositCents: 25,
  deliveryFeeCents: 300,
  totalCents: 1825,
  location: {
    name: "M&M Burger",
    address: "Am Amtshaus 13, 44359 Dortmund",
    phone: "0231 628 720 87",
  },
  items: [
    {
      itemNumber: "01",
      name: "Burger",
      quantity: 1,
      note: null,
      lineTotalCents: 1500,
      lineDepositCents: 25,
      options: [
        {
          id: "option",
          name: "Cola",
          groupName: "Getränk",
          priceDeltaCents: 0,
          depositCents: 25,
        },
      ],
    },
  ],
};

describe("order email", () => {
  it("renders German HTML and text with options, totals and guest link", () => {
    const result = renderOrderEmail({
      event: "order_received",
      recipientKind: "customer",
      order,
      siteUrl: "https://example.com",
    });
    expect(result.subject).toContain("Bestellung #M-42 erhalten");
    expect(result.html).toContain("Getränk");
    expect(result.html).toContain("Pfand");
    expect(result.html).toContain("Liefergebühr");
    expect(result.html).toContain("secret-token");
    expect(result.text).toContain("Gesamt: 18,25");
  });

  it("escapes customer content in HTML and omits guest links for accounts", () => {
    const result = renderOrderEmail({
      event: "cancelled",
      recipientKind: "branch",
      order: { ...order, userId: "user-id" },
      siteUrl: "https://example.com",
    });
    expect(result.html).toContain("Max &lt;script&gt;");
    expect(result.html).not.toContain("<script>");
    expect(result.html).not.toContain("secret-token");
  });

  it("uses a stable idempotency key per order event and recipient", () => {
    expect(orderEmailIdempotencyKey(order.id, "ready", "customer")).toBe(
      `order/${order.id}/ready/customer`,
    );
  });
});
