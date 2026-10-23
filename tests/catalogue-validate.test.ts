import { test } from "node:test";
import assert from "node:assert/strict";
import { parseNaira, parseProductStatusBody, slugify, validateProductInput } from "../src/lib/catalogue-validate";
import { fromPrice, isValidColor, unitPriceFor } from "../src/lib/products";

const base = {
  name: "Faux-Fur Duvet",
  category: "fur-duvets",
  blurb: "Deep, fluffy faux fur.",
  details: ["Warm", "  ", "Gentle wash"],
};

test("accepts a simple product with a single price", () => {
  const r = validateProductInput({ ...base, price: "₦28,000" });
  assert.ok(r.ok);
  assert.equal(r.value.price, 28000);
  assert.equal(r.value.slug, "faux-fur-duvet");
  assert.deepEqual(r.value.details, ["Warm", "Gentle wash"]); // blank lines dropped
});

test("with sizes, the base price is the cheapest size and any typed price is ignored", () => {
  const r = validateProductInput({
    ...base,
    price: 1,
    sizes: [
      { label: "Queen", price: "36000" },
      { label: "Single", price: "22,000" },
    ],
  });
  assert.ok(r.ok);
  assert.equal(r.value.price, 22000);
});

test("rejects bad prices, duplicate sizes/colours, bad hex and unknown categories", () => {
  const cases: [Record<string, unknown>, RegExp][] = [
    [{ price: 0 }, /price/i],
    [{ price: -5 }, /price/i],
    [{ price: "abc" }, /price/i],
    [{ price: 5_000_000_000 }, /price/i],
    [{ price: 100, category: "nope" }, /category/i],
    [{ sizes: [{ label: "A", price: 1 }, { label: " a ", price: 2 }] }, /twice/],
    [{ sizes: [{ label: "A", price: -1 }] }, /valid price/],
    [{ price: 100, colors: [{ name: "Red", hex: "red" }] }, /swatch/],
    [{ price: 100, colors: [{ name: "Red", hex: "#ff0000" }, { name: "RED", hex: "#00ff00" }] }, /twice/],
    [{ price: 100, name: " " }, /name/i],
  ];
  for (const [override, pattern] of cases) {
    const r = validateProductInput({ ...base, ...override });
    assert.ok(!r.ok, `expected failure for ${JSON.stringify(override)}`);
    assert.match(r.errors.join(" | "), pattern);
  }
});

test("rejects an invalid slug", () => {
  const r = validateProductInput({ ...base, price: 100, slug: "Bad Slug!" });
  assert.ok(!r.ok);
});

test("status body parser rejects malformed JSON shapes and unknown values", () => {
  assert.equal(parseProductStatusBody({ status: "ACTIVE" }), "ACTIVE");
  assert.equal(parseProductStatusBody({ status: "ARCHIVED" }), "ARCHIVED");
  assert.equal(parseProductStatusBody(null), null);
  assert.equal(parseProductStatusBody([]), null);
  assert.equal(parseProductStatusBody("ARCHIVED"), null);
  assert.equal(parseProductStatusBody({ status: "DELETED" }), null);
  assert.equal(parseProductStatusBody({}), null);
});

test("slugify and parseNaira", () => {
  assert.equal(slugify("Faux-Fur Duvet & Pillow!"), "faux-fur-duvet-and-pillow");
  assert.equal(slugify("  --Café  Curtains-- "), "cafe-curtains");
  assert.equal(parseNaira("₦ 25,000"), 25000);
  assert.equal(parseNaira(25000), 25000);
  assert.equal(parseNaira("25.5"), null);
  assert.equal(parseNaira("1e3"), null);
  assert.equal(parseNaira(1.5), null);
});

test("price resolution rejects forged sizes and colours", () => {
  const sized = { price: 100, sizes: [{ label: "Queen", price: 300 }], colors: [{ name: "Ivory", hex: "#ffffff" }] };
  assert.equal(unitPriceFor(sized, "Queen"), 300);
  assert.equal(unitPriceFor(sized, "King"), null);
  assert.equal(unitPriceFor(sized, null), null);
  assert.equal(fromPrice(sized), 300);

  const plain = { price: 100 };
  assert.equal(unitPriceFor(plain, null), 100);
  assert.equal(unitPriceFor(plain, "Queen"), null);

  assert.ok(isValidColor(sized, "Ivory"));
  assert.ok(!isValidColor(sized, "Pink"));
  assert.ok(!isValidColor(sized, null));
  assert.ok(isValidColor({}, null));
  assert.ok(!isValidColor({}, "Ivory"));
});
