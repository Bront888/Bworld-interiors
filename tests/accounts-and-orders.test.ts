import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  CUSTOMER_INACTIVITY_LIMIT_MS,
  CUSTOMER_INACTIVITY_LIMIT_SECONDS,
  customerActivityCookie,
  isCustomerInactive,
} from "../src/lib/customer-activity";
import { profileFromMetadata, validateOptionalAddress } from "../src/lib/customer-profile";
import { newOrderReference, normaliseReference, REFERENCE_PATTERN } from "../src/lib/order-reference";
import { safeCustomerDestination } from "../src/lib/customer-auth-utils";

const NOW = 1_800_000_000_000;
const HOUR = 60 * 60 * 1000;

// ---- 24-hour inactivity timeout ----

test("a customer active within the last 24 hours stays signed in", () => {
  assert.equal(isCustomerInactive(String(NOW), NOW), false);
  assert.equal(isCustomerInactive(String(NOW - 23 * HOUR), NOW), false);
});

test("a customer idle for 24 hours or more is signed out", () => {
  assert.equal(isCustomerInactive(String(NOW - 24 * HOUR), NOW), true);
  assert.equal(isCustomerInactive(String(NOW - 72 * HOUR), NOW), true);
});

test("a missing, malformed or future-dated activity record ends the session", () => {
  assert.equal(isCustomerInactive(undefined, NOW), true);
  assert.equal(isCustomerInactive("", NOW), true);
  assert.equal(isCustomerInactive("yesterday", NOW), true);
  assert.equal(isCustomerInactive(String(NOW + 2 * HOUR), NOW), true);
});

test("the activity cookie is httpOnly and expires after 24 hours", () => {
  assert.equal(CUSTOMER_INACTIVITY_LIMIT_MS, 24 * HOUR);
  const cookie = customerActivityCookie(NOW);
  assert.equal(cookie.value, String(NOW));
  assert.equal(cookie.options.httpOnly, true);
  assert.equal(cookie.options.maxAge, CUSTOMER_INACTIVITY_LIMIT_SECONDS);
});

// ---- Sign-up profile used to pre-fill checkout ----

test("checkout pre-fill reads only valid sign-up details", () => {
  const profile = profileFromMetadata({
    full_name: " Ada Obi ", phone: "08012345678", address: "12 Allen Avenue", city: "Allen", town: "Ikeja", state: "Lagos",
    role: "admin", price: 1,
  });
  assert.deepEqual(profile, { name: "Ada Obi", phone: "08012345678", address: "12 Allen Avenue", city: "Allen", town: "Ikeja", state: "Lagos" });
  // A town that does not belong to the saved state is dropped rather than pre-filled.
  assert.equal(profileFromMetadata({ state: "Rivers", town: "Ikeja" }).town, "");
});

test("missing or tampered sign-up details pre-fill as blank, never as bad data", () => {
  assert.deepEqual(profileFromMetadata(null), { name: "", phone: "", address: "", city: "", town: "", state: "" });
  const tampered = profileFromMetadata({ full_name: 42, address: "x".repeat(500), state: "Atlantis" });
  assert.equal(tampered.name, "");
  assert.equal(tampered.address, "");
  assert.equal(tampered.state, "");
});

test("the sign-up address fields are optional but validated when filled", () => {
  assert.equal(validateOptionalAddress({ address: "", city: "", town: "", state: "" }), null);
  assert.equal(validateOptionalAddress({ address: "12 Allen Avenue", city: "Allen", town: "Ikeja", state: "Lagos" }), null);
  assert.notEqual(validateOptionalAddress({ address: "abc", city: "", town: "", state: "" }), null);
  assert.notEqual(validateOptionalAddress({ address: "", city: "", town: "", state: "Atlantis" }), null);
  assert.notEqual(validateOptionalAddress({ address: "", city: "", town: "Ikeja", state: "Rivers" }), null);
});

// ---- Short order references ----

test("order references are short and readable", () => {
  for (let i = 0; i < 500; i++) {
    const reference = newOrderReference();
    assert.match(reference, REFERENCE_PATTERN);
    assert.equal(reference.length, 9);
    assert.doesNotMatch(reference.slice(3), /[01OIL]/);
  }
});

test("order references are random enough not to repeat in practice", () => {
  const seen = new Set(Array.from({ length: 5000 }, newOrderReference));
  assert.ok(seen.size >= 4995);
});

test("typed references are normalised (case and spaces ignored)", () => {
  assert.equal(normaliseReference(" bw-7k3 qx9 "), "BW-7K3QX9");
});

test("sign-in can return customers to checkout or their order, never off-site", () => {
  assert.equal(safeCustomerDestination("/checkout"), "/checkout");
  assert.equal(safeCustomerDestination("/order/BW-7K3QX9"), "/order/BW-7K3QX9");
  assert.equal(safeCustomerDestination("//evil.example"), "/account");
  assert.equal(safeCustomerDestination("https://evil.example"), "/account");
  assert.equal(safeCustomerDestination("/order/../b/admin"), "/account");
});

// ---- Server-side guarantees (source checks for code paths that need a live Supabase) ----

const checkoutRoute = readFileSync(new URL("../src/app/api/checkout/route.ts", import.meta.url), "utf8");

test("checkout refuses anyone not signed in, before reading the order", () => {
  const signInCheck = checkoutRoute.indexOf('"sign_in_required"');
  assert.ok(signInCheck > 0, "checkout must return sign_in_required");
  assert.ok(signInCheck < checkoutRoute.indexOf("await req.json()"), "sign-in check must run before the body is read");
});

test("every order is created with its owner and with server-side prices", () => {
  assert.match(checkoutRoute, /customerId: customerAccount\.id/);
  // What the browser sends is reduced to slug/size/colour/quantity: it has no price field.
  assert.match(checkoutRoute, /type WantedItem = \{ slug: string; size: string \| null; color: string \| null; qty: number \}/);
  // Prices come from the catalogue in the database; totals are computed from those.
  assert.match(checkoutRoute, /const unitPrice = unitPriceFor\(product, item\.size\)/);
  assert.match(checkoutRoute, /const deliveryFee = deliveryFor\(subtotal\)/);
});

test("the order page shows an order only to the customer who placed it", () => {
  const orderPage = readFileSync(new URL("../src/app/order/[reference]/page.tsx", import.meta.url), "utf8");
  assert.match(orderPage, /order\.customerId !== customer\.id\) notFound\(\)/);
});
