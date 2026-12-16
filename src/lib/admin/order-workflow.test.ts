import { describe, expect, it } from "vitest";

import { canTransitionOrder, nextOrderStatus } from "./order-workflow";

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
});
