import type { FulfillmentStatus, OrderStatus } from "@prisma/client";

export const fulfillmentStatuses = ["UNFULFILLED", "PROCESSING", "FULFILLED", "CANCELLED"] as const satisfies readonly FulfillmentStatus[];

export function fulfillmentTransitionProblem(payment: OrderStatus, from: FulfillmentStatus, to: FulfillmentStatus): string | null {
  if (!(fulfillmentStatuses as readonly string[]).includes(to)) return "Choose a valid order status.";
  if (from === to) return "This order already has that status.";
  if (from === "FULFILLED" || from === "CANCELLED") return "This order is closed and cannot be changed.";
  if (to === "CANCELLED" && payment !== "FAILED") return "Only failed-payment orders can be cancelled here. Paid or pending payment status is preserved.";
  if (to === "PROCESSING" && payment !== "PAID") return "Only paid orders can move into processing.";
  if (to === "FULFILLED" && (payment !== "PAID" || from !== "PROCESSING")) return "Only a paid order in processing can be fulfilled.";
  if (to === "UNFULFILLED") return "Orders cannot be moved back to unfulfilled.";
  return null;
}
