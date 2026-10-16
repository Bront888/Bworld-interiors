"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { createSession } from "@/lib/admin-auth";
import { dummyHash, PASSWORD_MAX, verifyPassword } from "@/lib/password";

export type LoginState = { error?: string };

const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

// One message for every failure (unknown email, wrong password, locked account)
// so the form can't be used to discover which emails have admin accounts.
const FAILED: LoginState = {
  error: "That email and password don't match, or the account is temporarily locked. Please try again in a few minutes.",
};

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const password = String(formData.get("password") ?? "").slice(0, PASSWORD_MAX);
  if (!email || !password) return FAILED;

  const user = await prisma.adminUser.findUnique({ where: { email } });
  const locked = !!user?.lockedUntil && user.lockedUntil > new Date();

  // Always do the expensive hash comparison, even for unknown or locked accounts,
  // so response time doesn't reveal whether the account exists.
  const matches = await verifyPassword(password, user?.passwordHash ?? (await dummyHash()));

  if (!user || locked || !matches) {
    if (user && !locked) {
      const updated = await prisma.adminUser.update({
        where: { id: user.id },
        data: { failedAttempts: { increment: 1 } },
        select: { failedAttempts: true },
      });
      if (updated.failedAttempts >= MAX_ATTEMPTS) {
        await prisma.adminUser.update({
          where: { id: user.id },
          data: { failedAttempts: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) },
        });
      }
    }
    return FAILED;
  }

  await prisma.adminUser.update({
    where: { id: user.id },
    data: { failedAttempts: 0, lockedUntil: null, lastLoginAt: new Date() },
  });
  await createSession(user.id);
  redirect("/b/admin");
}
