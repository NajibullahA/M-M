import type { Enums } from "@/types/database.types";

export type OrderStatus = Enums<"order_status">;
export type OrderType = Enums<"order_type">;

export const terminalOrderStatuses: OrderStatus[] = ["completed", "cancelled"];

export function allowedOrderTransitions(
  status: OrderStatus,
  type: OrderType,
): OrderStatus[] {
  switch (status) {
    case "pending_payment":
      return ["new", "cancelled"];
    case "new":
      return ["accepted", "cancelled"];
    case "accepted":
      return ["preparing", "cancelled"];
    case "preparing":
      return ["ready", "cancelled"];
    case "ready":
      return [
        type === "delivery" ? "out_for_delivery" : "completed",
        "cancelled",
      ];
    case "out_for_delivery":
      return ["completed", "cancelled"];
    default:
      return [];
  }
}

export function canTransitionOrder(
  from: OrderStatus,
  to: OrderStatus,
  type: OrderType,
) {
  return allowedOrderTransitions(from, type).includes(to);
}

export function nextOrderStatus(status: OrderStatus, type: OrderType) {
  return allowedOrderTransitions(status, type).find(
    (candidate) => candidate !== "cancelled",
  );
}
