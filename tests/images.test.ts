import { test } from "node:test";
import assert from "node:assert/strict";
import { sniffImageType } from "../src/lib/images";

const pad = (head: number[], len = 32) => Uint8Array.from([...head, ...new Array(len - head.length).fill(0)]);
const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0));

test("recognises JPEG, PNG and WebP by their real bytes", () => {
  assert.equal(sniffImageType(pad([0xff, 0xd8, 0xff, 0xe0])), "image/jpeg");
  assert.equal(sniffImageType(pad([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), "image/png");
  assert.equal(sniffImageType(pad([...ascii("RIFF"), 0, 0, 0, 0, ...ascii("WEBP")])), "image/webp");
});

test("rejects SVG, HTML, GIF, empty and truncated files", () => {
  assert.equal(sniffImageType(Uint8Array.from(ascii('<svg xmlns="http://www.w3.org/2000/svg"></svg>'))), null);
  assert.equal(sniffImageType(Uint8Array.from(ascii("<html><script>alert(1)</script></html>"))), null);
  assert.equal(sniffImageType(pad(ascii("GIF89a"))), null);
  assert.equal(sniffImageType(new Uint8Array(0)), null);
  assert.equal(sniffImageType(Uint8Array.from([0xff, 0xd8, 0xff])), null);
  // RIFF container that is not WebP (e.g. WAV)
  assert.equal(sniffImageType(pad([...ascii("RIFF"), 0, 0, 0, 0, ...ascii("WAVE")])), null);
});
