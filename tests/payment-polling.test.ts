import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { nextPaymentCheckDelay, PAYMENT_CHECK_STEADY_INTERVAL } from "../src/lib/payment-polling";

const SECOND = 1000;
const MINUTE = 60 * SECOND;

test("checks every 10 seconds during the first minute", () => {
  assert.equal(nextPaymentCheckDelay(0), 10 * SECOND);
  assert.equal(nextPaymentCheckDelay(59 * SECOND), 10 * SECOND);
});

test("checks every 30 seconds until 5 minutes", () => {
  assert.equal(nextPaymentCheckDelay(1 * MINUTE), 30 * SECOND);
  assert.equal(nextPaymentCheckDelay(4 * MINUTE + 59 * SECOND), 30 * SECOND);
});

test("then checks every 10 minutes for as long as the page is open", () => {
  assert.equal(PAYMENT_CHECK_STEADY_INTERVAL, 10 * MINUTE);
  assert.equal(nextPaymentCheckDelay(5 * MINUTE), 10 * MINUTE);
  assert.equal(nextPaymentCheckDelay(6 * 60 * MINUTE), 10 * MINUTE);
});

test("the order page checks automatically only while the payment is pending", () => {
  const page = readFileSync(new URL("../src/app/order/[reference]/page.tsx", import.meta.url), "utf8");
  assert.match(page, /\{!paid && !failed && <PaymentStatusRefresher \/>\}/);
});
