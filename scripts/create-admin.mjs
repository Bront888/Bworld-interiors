// Creates (or resets) an admin account from the command line. This is how the
// FIRST admin is made; after that, admins can add each other from /b/admin/account.
//
//   npm run admin:create
//   (or set ADMIN_EMAIL and ADMIN_PASSWORD in the environment to skip the prompts)
//
// It needs DATABASE_URL (from your .env file) and `npx prisma db push` to have been run.

import { randomBytes, scrypt } from "node:crypto";
import { createInterface } from "node:readline";
import { PrismaClient } from "@prisma/client";

try {
  process.loadEnvFile?.(".env"); // Node 20.12+; harmless if the file is missing
} catch {
  /* no .env file: rely on the real environment */
}

// MUST match src/lib/password.ts exactly (scrypt$N$r$p$salt$hash). tests/password.test.ts checks this.
const N = 2 ** 15, R = 8, P = 1, KEYLEN = 64;
const hashPassword = (password) =>
  new Promise((resolve, reject) => {
    const salt = randomBytes(16);
    scrypt(password.normalize("NFKC"), salt, KEYLEN, { N, r: R, p: P, maxmem: 128 * N * R * 2 }, (err, key) => {
      if (err) reject(err);
      else resolve(["scrypt", N, R, P, salt.toString("base64"), key.toString("base64")].join("$"));
    });
  });

function ask(question, { hidden = false } = {}) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
      // Don't echo the password while it is typed.
      rl._writeToOutput = (text) => {
        if (text.includes(question)) rl.output.write(text);
      };
    }
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write("\n");
      resolve(answer);
    });
  });
}

const email = (process.env.ADMIN_EMAIL || (await ask("Admin email: "))).trim().toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("That doesn't look like a valid email address.");
  process.exit(1);
}

const password = process.env.ADMIN_PASSWORD || (await ask("Password (at least 10 characters): ", { hidden: true }));
if (password.length < 10 || password.length > 128 || password.toLowerCase() === email) {
  console.error("Use a password of 10-128 characters that isn't your email address.");
  process.exit(1);
}

const prisma = new PrismaClient();
try {
  const passwordHash = await hashPassword(password);
  const existing = await prisma.adminUser.findUnique({ where: { email } });
  if (existing) {
    await prisma.adminUser.update({
      where: { email },
      data: { passwordHash, failedAttempts: 0, lockedUntil: null },
    });
    await prisma.adminSession.deleteMany({ where: { userId: existing.id } });
    console.log(`Updated the password for ${email} (all existing sessions were signed out).`);
  } else {
    await prisma.adminUser.create({ data: { email, passwordHash } });
    console.log(`Created admin account for ${email}. Sign in at /b/admin/login.`);
  }
} finally {
  await prisma.$disconnect();
}
