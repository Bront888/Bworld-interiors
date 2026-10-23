import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeWhatsappNumber, whatsappLinkFor } from "../src/lib/whatsapp";

test("normalizes Nigerian international WhatsApp numbers", () => {
  assert.equal(normalizeWhatsappNumber("+234 801 234 5678"), "2348012345678");
});

test("converts Nigerian national and local WhatsApp formats", () => {
  assert.equal(normalizeWhatsappNumber("0801-234-5678"), "2348012345678");
  assert.equal(normalizeWhatsappNumber("801 234 5678"), "2348012345678");
});

test("rejects missing and malformed WhatsApp numbers", () => {
  assert.equal(normalizeWhatsappNumber(undefined), "");
  assert.equal(normalizeWhatsappNumber(""), "");
  assert.equal(normalizeWhatsappNumber("12345"), "");
  assert.equal(normalizeWhatsappNumber("234801234567890"), "");
});

test("builds an encoded WhatsApp link for a valid configured number", () => {
  const link = whatsappLinkFor("+234 801 234 5678", "Order request: bedsheet & pillow");
  assert.match(link, /^https:\/\/wa\.me\/234\d{10}\?text=/);
  assert.ok(link.includes(encodeURIComponent("Order request: bedsheet & pillow")));
});

test("returns no WhatsApp link when the number is missing or malformed", () => {
  assert.equal(whatsappLinkFor(undefined, "Hello"), "");
  assert.equal(whatsappLinkFor("12345", "Hello"), "");
});
