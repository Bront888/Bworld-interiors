import assert from "node:assert/strict";
import test from "node:test";
import {
  CHECKOUT_RATE_LIMIT_MAX_ATTEMPTS,
  CHECKOUT_RATE_LIMIT_WINDOW_MS,
  isCheckoutAttemptAllowed,
} from "../src/lib/checkout-rate-limit";

test("checkout throttle uses a bounded 15-minute attempt budget", () => {
  assert.equal(CHECKOUT_RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000);
  assert.equal(CHECKOUT_RATE_LIMIT_MAX_ATTEMPTS, 20);
  assert.equal(isCheckoutAttemptAllowed(1), true);
  assert.equal(isCheckoutAttemptAllowed(CHECKOUT_RATE_LIMIT_MAX_ATTEMPTS), true);
  assert.equal(isCheckoutAttemptAllowed(CHECKOUT_RATE_LIMIT_MAX_ATTEMPTS + 1), false);
  assert.equal(isCheckoutAttemptAllowed(0), false);
  assert.equal(isCheckoutAttemptAllowed(Number.MAX_SAFE_INTEGER + 1), false);
});
