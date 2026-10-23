import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes, scrypt } from "node:crypto";
import { hashPassword, passwordProblem, verifyPassword } from "../src/lib/password";

test("hash then verify round-trips; wrong passwords fail", async () => {
  const hash = await hashPassword("correct horse battery");
  assert.match(hash, /^scrypt\$32768\$8\$1\$/);
  assert.ok(await verifyPassword("correct horse battery", hash));
  assert.ok(!(await verifyPassword("correct horse batterz", hash)));
  assert.ok(!(await verifyPassword("", hash)));
});

test("two hashes of the same password differ (random salt)", async () => {
  assert.notEqual(await hashPassword("same-password-1"), await hashPassword("same-password-1"));
});

test("malformed stored hashes never verify", async () => {
  for (const bad of ["", "plain", "scrypt$1$2", "bcrypt$a$b$c$d$e", "scrypt$x$8$1$AAAA$BBBB"]) {
    assert.ok(!(await verifyPassword("anything-long-enough", bad).catch(() => false)), bad);
  }
});

// scripts/create-admin.mjs hashes passwords with its own copy of this routine.
// If the two ever drift apart, accounts created by the script could not sign in.
test("a hash made the way scripts/create-admin.mjs makes it verifies in the app", async () => {
  const N = 2 ** 15, R = 8, P = 1, KEYLEN = 64;
  const password = "script-made-password";
  const salt = randomBytes(16);
  const key = await new Promise<Buffer>((resolve, reject) =>
    scrypt(password.normalize("NFKC"), salt, KEYLEN, { N, r: R, p: P, maxmem: 128 * N * R * 2 }, (e, k) => (e ? reject(e) : resolve(k))),
  );
  const stored = ["scrypt", N, R, P, salt.toString("base64"), key.toString("base64")].join("$");
  assert.ok(await verifyPassword(password, stored));
});

test("password rules", () => {
  assert.ok(passwordProblem("short"));
  assert.ok(passwordProblem("aaaaaaaaaaaa"));
  assert.ok(passwordProblem("   "));
  assert.ok(passwordProblem("owner@bworld.com", "Owner@Bworld.com"));
  assert.ok(passwordProblem("x".repeat(129)));
  assert.equal(passwordProblem("a decent passphrase"), null);
});
