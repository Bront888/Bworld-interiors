import assert from "node:assert/strict";
import test from "node:test";
import { customerAuthKey, safeCustomerDestination } from "../src/lib/customer-auth-utils";

test("customer callback destinations stay inside allowed account paths", () => {
  assert.equal(safeCustomerDestination("/account"), "/account");
  assert.equal(safeCustomerDestination("/account/orders"), "/account/orders");
  assert.equal(safeCustomerDestination("/checkout"), "/checkout");
  assert.equal(safeCustomerDestination("//attacker.example"), "/account");
  assert.equal(safeCustomerDestination("https://attacker.example"), "/account");
  assert.equal(safeCustomerDestination("/\\attacker.example"), "/account");
  assert.equal(safeCustomerDestination("/b/admin"), "/account");
});

test("customer rate-limit keys are keyed and scoped", () => {
  const secret = "local-test-secret";
  const key = customerAuthKey("customer-login", "192.0.2.45", secret);
  assert.equal(key, customerAuthKey("customer-login", "192.0.2.45", secret));
  assert.notEqual(key, customerAuthKey("customer-recover", "192.0.2.45", secret));
  assert.notEqual(key, customerAuthKey("customer-login", "192.0.2.46", secret));
  assert.equal(key.includes("192.0.2.45"), false);
});
