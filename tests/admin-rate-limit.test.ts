import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ADMIN_LOGIN_MAX_ATTEMPTS,
  getClientAddress,
  hashClientAddress,
  isAdminLoginAttemptAllowed,
} from "../src/lib/admin-rate-limit";

test("does not trust proxy IP headers unless explicitly enabled", () => {
  const previous = process.env.TRUST_PROXY_IP_HEADERS;
  delete process.env.TRUST_PROXY_IP_HEADERS;
  try {
    assert.equal(
      getClientAddress(new Headers({ "x-real-ip": "203.0.113.10", "x-forwarded-for": "198.51.100.7" })),
      null,
    );
    process.env.TRUST_PROXY_IP_HEADERS = "false";
    assert.equal(getClientAddress(new Headers({ "x-real-ip": "203.0.113.10" })), null);
  } finally {
    if (previous === undefined) delete process.env.TRUST_PROXY_IP_HEADERS;
    else process.env.TRUST_PROXY_IP_HEADERS = previous;
  }
});

test("uses validated proxy IP headers only after explicit opt-in", () => {
  const previous = process.env.TRUST_PROXY_IP_HEADERS;
  process.env.TRUST_PROXY_IP_HEADERS = "true";
  try {
    assert.equal(
      getClientAddress(new Headers({ "x-real-ip": "203.0.113.10", "x-forwarded-for": "198.51.100.7" })),
      "203.0.113.10",
    );
    assert.equal(getClientAddress(new Headers({ "cf-connecting-ip": "192.0.2.55" })), "192.0.2.55");
    assert.equal(getClientAddress(new Headers({ "cf-connecting-ip": "invalid" })), null);
    assert.equal(getClientAddress(new Headers({ "cf-connecting-ip": "invalid", "x-real-ip": "203.0.113.10" })), null);
    assert.equal(getClientAddress(new Headers({ "x-forwarded-for": "198.51.100.7, 203.0.113.10" })), "198.51.100.7");
    assert.equal(getClientAddress(new Headers({ "x-forwarded-for": "not-an-ip, 203.0.113.10" })), null);
  } finally {
    if (previous === undefined) delete process.env.TRUST_PROXY_IP_HEADERS;
    else process.env.TRUST_PROXY_IP_HEADERS = previous;
  }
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
