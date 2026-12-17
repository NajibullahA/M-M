import { describe, expect, it } from "vitest";

import {
  canTransitionOrder,
  nextOrderStatus,
  type OrderStatus,
} from "./order-workflow";

describe("admin order workflow", () => {
  it("enforces the kitchen sequence", () => {
    expect(canTransitionOrder("new", "accepted", "pickup")).toBe(true);
    expect(canTransitionOrder("new", "ready", "pickup")).toBe(false);
    expect(canTransitionOrder("accepted", "preparing", "pickup")).toBe(true);
  });

  it("adds delivery dispatch only for delivery orders", () => {
    expect(nextOrderStatus("ready", "delivery")).toBe("out_for_delivery");
    expect(nextOrderStatus("ready", "pickup")).toBe("completed");
    expect(canTransitionOrder("ready", "completed", "delivery")).toBe(false);
  });

  it("does not transition terminal orders", () => {
    expect(nextOrderStatus("completed", "pickup")).toBeUndefined();
    expect(canTransitionOrder("cancelled", "new", "delivery")).toBe(false);
  });

  it("follows the complete pickup status flow", () => {
    const flow: string[] = ["new"];
    let status: OrderStatus = "new";
    while (true) {
      const next = nextOrderStatus(status, "pickup");
      if (!next) break;
      expect(canTransitionOrder(status, next, "pickup")).toBe(true);
      flow.push(next);
      status = next;
    }
    expect(flow).toEqual([
      "new",
      "accepted",
      "preparing",
      "ready",
      "completed",
    ]);
  });

  it("follows the complete delivery status flow", () => {
    const flow: string[] = ["new"];
    let status: OrderStatus = "new";
    while (true) {
      const next = nextOrderStatus(status, "delivery");
      if (!next) break;
      expect(canTransitionOrder(status, next, "delivery")).toBe(true);
      flow.push(next);
      status = next;
    }
    expect(flow).toEqual([
      "new",
      "accepted",
      "preparing",
      "ready",
      "out_for_delivery",
      "completed",
    ]);
  });
});
