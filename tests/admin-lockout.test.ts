import assert from "node:assert/strict";
import test from "node:test";
import {
  ADMIN_ACCOUNT_FAILURE_LIMIT,
  ADMIN_ACCOUNT_LOCK_MS,
  isAdminAccountLocked,
} from "../src/lib/admin-lockout-policy";

test("admin account lockout has a bounded failure threshold and duration", () => {
  assert.equal(ADMIN_ACCOUNT_FAILURE_LIMIT, 5);
  assert.equal(ADMIN_ACCOUNT_LOCK_MS, 15 * 60 * 1000);
});

test("active account locks are enforced and expired locks permit another attempt", () => {
  const now = new Date("2026-10-23T12:00:00.000Z");
  assert.equal(isAdminAccountLocked(new Date(now.getTime() + 1), now), true);
  assert.equal(isAdminAccountLocked(now, now), false);
  assert.equal(isAdminAccountLocked(new Date(now.getTime() - 1), now), false);
  assert.equal(isAdminAccountLocked(null, now), false);
});
