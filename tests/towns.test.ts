import test from "node:test";
import assert from "node:assert/strict";
import { NIGERIAN_STATES } from "../src/lib/config";
import { LGAS_BY_STATE, isTownOfState, townsFor } from "../src/lib/nigeria-lgas";

test("every state has towns and every town list belongs to a known state", () => {
  for (const s of NIGERIAN_STATES) assert.ok(townsFor(s).length > 0, `${s} has no towns`);
  for (const key of Object.keys(LGAS_BY_STATE)) assert.ok((NIGERIAN_STATES as readonly string[]).includes(key), `${key} is not a known state`);
});

test("there are 774 LGAs in total (including the 6 FCT area councils)", () => {
  const total = Object.values(LGAS_BY_STATE).reduce((n, l) => n + l.length, 0);
  assert.equal(total, 774);
});

test("a town only belongs to its own state", () => {
  assert.equal(isTownOfState("Lagos", "Ikeja"), true);
  assert.equal(isTownOfState("Rivers", "Ikeja"), false);
  assert.equal(isTownOfState("Atlantis", "Ikeja"), false);
  assert.equal(isTownOfState("Katsina", "Katsina"), true);
});
