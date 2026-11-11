import test from "node:test";
import assert from "node:assert/strict";
import { appendEvent, isInterestEvent, MAX_EVENTS, rankForYou, type InterestEvent } from "../src/lib/interests";

const NOW = Date.UTC(2026, 10, 11);
const ev = (slug: string, category: string, kind: InterestEvent["kind"], daysAgo = 0): InterestEvent => ({ slug, category, kind, at: NOW - daysAgo * 86_400_000 });
const catalogue = [
  { slug: "a", category: "pillows" }, { slug: "b", category: "pillows" },
  { slug: "c", category: "towels" }, { slug: "d", category: "curtains" },
];

test("no history means no picks", () => {
  assert.deepEqual(rankForYou(catalogue, [], 4, NOW), []);
});

test("categories the customer engaged with come first, bought items are left out", () => {
  const picks = rankForYou(catalogue, [ev("a", "pillows", "buy"), ev("c", "towels", "view")], 4, NOW).map((p) => p.slug);
  assert.deepEqual(picks, ["b", "c"]);
});

test("adding to cart outweighs a view, and recent beats old", () => {
  assert.equal(rankForYou(catalogue, [ev("c", "towels", "view"), ev("d", "curtains", "cart")], 4, NOW)[0].slug, "d");
  assert.equal(rankForYou(catalogue, [ev("c", "towels", "cart", 60), ev("d", "curtains", "cart", 0)], 4, NOW)[0].slug, "d");
});

test("history is capped and tampered storage values are rejected", () => {
  let events: InterestEvent[] = [];
  for (let i = 0; i < MAX_EVENTS + 20; i++) events = appendEvent(events, ev("a", "pillows", "view", i));
  assert.equal(events.length, MAX_EVENTS);
  assert.equal(isInterestEvent({ slug: "a", category: "x", kind: "hack", at: 1 }), false);
  assert.equal(isInterestEvent({ slug: "", category: "x", kind: "view", at: 1 }), false);
  assert.equal(isInterestEvent(null), false);
});
