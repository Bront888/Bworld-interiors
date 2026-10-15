import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isFailedPaystackPayment,
  isSuccessfulPaystackPayment,
} from "./payment-integrity.ts";

const reference = "BW-test-reference";
const total = 17500;
const exactSuccess = { status: "success", reference, amount: total * 100, currency: "NGN" };

test("accepts successful evidence matching reference, NGN, and exact total", () => {
  assert.equal(isSuccessfulPaystackPayment(reference, total, exactSuccess), true);
});

test("rejects a different transaction reference", () => {
  assert.equal(isSuccessfulPaystackPayment(reference, total, { ...exactSuccess, reference: "other" }), false);
});

test("rejects a different currency", () => {
  assert.equal(isSuccessfulPaystackPayment(reference, total, { ...exactSuccess, currency: "USD" }), false);
});

test("rejects a mismatched amount", () => {
  assert.equal(isSuccessfulPaystackPayment(reference, total, { ...exactSuccess, amount: total * 100 - 1 }), false);
});

test("rejects unsafe or fractional amounts", () => {
  assert.equal(isSuccessfulPaystackPayment(reference, total, { ...exactSuccess, amount: 1.5 }), false);
  assert.equal(isSuccessfulPaystackPayment(reference, Number.MAX_SAFE_INTEGER, exactSuccess), false);
});

test("does not treat a pending transaction as successful", () => {
  assert.equal(isSuccessfulPaystackPayment(reference, total, { ...exactSuccess, status: "pending" }), false);
});

test("accepts a failed result only when its reference, currency, and amount match", () => {
  assert.equal(isFailedPaystackPayment(reference, total, { ...exactSuccess, status: "failed" }), true);
  assert.equal(isFailedPaystackPayment(reference, total, { ...exactSuccess, status: "failed", currency: "USD" }), false);
});
