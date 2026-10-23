import { test } from "node:test";
import assert from "node:assert/strict";
import { fulfillmentTransitionProblem } from "../src/lib/fulfillment";

test("only paid orders can enter processing, then be fulfilled", () => {
  assert.match(fulfillmentTransitionProblem("PENDING", "UNFULFILLED", "PROCESSING") ?? "", /paid orders/i);
  assert.match(fulfillmentTransitionProblem("FAILED", "UNFULFILLED", "PROCESSING") ?? "", /paid orders/i);
  assert.equal(fulfillmentTransitionProblem("PAID", "UNFULFILLED", "PROCESSING"), null);
  assert.match(fulfillmentTransitionProblem("PAID", "UNFULFILLED", "FULFILLED") ?? "", /processing/i);
  assert.equal(fulfillmentTransitionProblem("PAID", "PROCESSING", "FULFILLED"), null);
});

test("cancellation never changes or obscures payment evidence", () => {
  assert.match(fulfillmentTransitionProblem("PENDING", "UNFULFILLED", "CANCELLED") ?? "", /failed-payment/i);
  assert.equal(fulfillmentTransitionProblem("FAILED", "UNFULFILLED", "CANCELLED"), null);
  assert.match(fulfillmentTransitionProblem("PAID", "UNFULFILLED", "CANCELLED") ?? "", /failed-payment/i);
});

test("closed orders cannot transition again and reset is forbidden", () => {
  assert.match(fulfillmentTransitionProblem("PAID", "FULFILLED", "PROCESSING") ?? "", /closed/i);
  assert.match(fulfillmentTransitionProblem("PENDING", "CANCELLED", "UNFULFILLED") ?? "", /closed/i);
  assert.match(fulfillmentTransitionProblem("PAID", "PROCESSING", "UNFULFILLED") ?? "", /moved back/i);
  assert.match(fulfillmentTransitionProblem("PAID", "PROCESSING", "PROCESSING") ?? "", /already/i);
});
