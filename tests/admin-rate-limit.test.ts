import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ADMIN_LOGIN_MAX_ATTEMPTS,
  getClientAddress,
  hashClientAddress,
  isAdminLoginAttemptAllowed,
} from "../src/lib/admin-rate-limit";

test("uses a validated host-provided IP before forwarded headers", () => {
  assert.equal(
    getClientAddress(new Headers({ "x-real-ip": "203.0.113.10", "x-forwarded-for": "198.51.100.7" })),
    "203.0.113.10",
  );
});

test("uses the first valid forwarded IP when the host IP header is absent", () => {
  assert.equal(getClientAddress(new Headers({ "x-forwarded-for": "198.51.100.7, 203.0.113.10" })), "198.51.100.7");
  assert.equal(getClientAddress(new Headers({ "x-forwarded-for": "not-an-ip, 203.0.113.10" })), "unknown");
});

test("rate limit allows the configured budget and rejects attempts beyond it", () => {
  assert.equal(isAdminLoginAttemptAllowed(1), true);
  assert.equal(isAdminLoginAttemptAllowed(ADMIN_LOGIN_MAX_ATTEMPTS), true);
  assert.equal(isAdminLoginAttemptAllowed(ADMIN_LOGIN_MAX_ATTEMPTS + 1), false);
  assert.equal(isAdminLoginAttemptAllowed(0), false);
  assert.equal(isAdminLoginAttemptAllowed(Number.MAX_SAFE_INTEGER + 1), false);
});

test("client address hashes are stable, keyed, and do not reveal the source address", () => {
  const first = hashClientAddress("203.0.113.10", "test-only-secret");
  assert.equal(first, hashClientAddress("203.0.113.10", "test-only-secret"));
  assert.notEqual(first, hashClientAddress("203.0.113.11", "test-only-secret"));
  assert.notEqual(first, hashClientAddress("203.0.113.10", "different-test-secret"));
  assert.doesNotMatch(first, /203\.0\.113/);
});