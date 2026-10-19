import { test } from "node:test";
import assert from "node:assert/strict";
import { lineKey } from "../src/lib/cart";

test("cart line keys distinguish size and colour", () => {
  assert.equal(lineKey("duvet", "Queen", "Ivory"), '["duvet","Queen","Ivory"]');
  assert.equal(lineKey("pillow", null, null), '["pillow",null,null]');
  assert.notEqual(lineKey("duvet", "Queen", "Ivory"), lineKey("duvet", "King", "Ivory"));
});
