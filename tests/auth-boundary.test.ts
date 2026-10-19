import assert from "node:assert/strict";
import test from "node:test";
import { ADMIN_COOKIE, CUSTOMER_AUTH_COOKIE, hasAdminCookie } from "../src/lib/auth-cookie-names";

test("customer auth cookie is distinct from the admin session cookie", () => {
  assert.notEqual(CUSTOMER_AUTH_COOKIE, ADMIN_COOKIE);
});

test("a customer-only cookie cannot pass the admin middleware gate", () => {
  const customerCookies = new Set([CUSTOMER_AUTH_COOKIE]);
  assert.equal(hasAdminCookie({ has: (name) => customerCookies.has(name) }), false);
});

test("the admin middleware gate recognizes only the admin cookie name", () => {
  const adminCookies = new Set([ADMIN_COOKIE]);
  assert.equal(hasAdminCookie({ has: (name) => adminCookies.has(name) }), true);
});
