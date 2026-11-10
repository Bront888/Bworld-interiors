// How often a pending order page re-checks the payment (owner requirement, 2026-11-10: the
// page must update to "Payment received" without the customer reloading it).
//
// Paystack usually confirms within seconds, so check often at first, then settle into the
// owner's 10-minute interval. Each check re-runs the order page on the server, which
// verifies the payment with Paystack and updates the order.

const SECOND = 1000;
const MINUTE = 60 * SECOND;

export const PAYMENT_CHECK_SCHEDULE = [
  { until: 1 * MINUTE, every: 10 * SECOND },
  { until: 5 * MINUTE, every: 30 * SECOND },
] as const;
export const PAYMENT_CHECK_STEADY_INTERVAL = 10 * MINUTE;

/** Delay before the next check, given how long the page has been waiting. */
export function nextPaymentCheckDelay(waitingMs: number): number {
  for (const step of PAYMENT_CHECK_SCHEDULE) {
    if (waitingMs < step.until) return step.every;
  }
  return PAYMENT_CHECK_STEADY_INTERVAL;
}
