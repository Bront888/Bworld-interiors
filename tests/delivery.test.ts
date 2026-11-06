import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  CONFIRMED_DELIVERY_FEE,
  CONFIRMED_FREE_DELIVERY_OVER,
  configuredNaira,
  deliveryFor,
} from "../src/lib/config";

test("uses the owner-confirmed delivery policy (₦3,000, free from ₦60,000)", () => {
  assert.equal(CONFIRMED_DELIVERY_FEE, 3000);
  assert.equal(CONFIRMED_FREE_DELIVERY_OVER, 60000);
});

test("charges the flat fee below the free-delivery threshold", () => {
  assert.equal(deliveryFor(1), 3000);
  assert.equal(deliveryFor(59_999), 3000);
});

test("delivery is free at and above the threshold, and zero for an empty cart", () => {
  assert.equal(deliveryFor(60_000), 0);
  assert.equal(deliveryFor(250_000), 0);
  assert.equal(deliveryFor(0), 0);
});

test("ignores malformed overrides and falls back to the confirmed values", () => {
  assert.equal(configuredNaira(undefined, 3000), 3000);
  assert.equal(configuredNaira("", 3000), 3000);
  assert.equal(configuredNaira("-5", 3000), 3000);
  assert.equal(configuredNaira("3,000", 3000), 3000);
  assert.equal(configuredNaira("4500", 3000), 4500);
});

// Runtime vars reach the Worker's server code but not the prebuilt browser bundle,
// so a delivery value here makes the cart total differ from the amount charged.
test("wrangler.jsonc sets no runtime delivery overrides", () => {
  const wrangler = readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8");
  const activeLines = wrangler.split("\n").filter((line) => !line.trim().startsWith("//"));
  assert.ok(
    !activeLines.some((line) => /"NEXT_PUBLIC_(FREE_)?DELIVERY_/.test(line)),
    "Remove NEXT_PUBLIC_DELIVERY_* from wrangler.jsonc vars; change src/lib/config.ts instead.",
  );
});
