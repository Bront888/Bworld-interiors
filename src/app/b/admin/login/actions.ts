"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { createSession } from "@/lib/admin-auth";
import { consumeAdminLoginAttempt } from "@/lib/admin-rate-limit";
import { dummyHash, PASSWORD_MAX, verifyPassword } from "@/lib/password";
import { ADMIN_ACCOUNT_FAILURE_LIMIT, ADMIN_ACCOUNT_LOCK_MS, isAdminAccountLocked } from "@/lib/admin-lockout-policy";

export type LoginState = { error?: string };

const FAILED: LoginState = { error: "That email and password don't match." };
const LIMITED: LoginState = { error: "Too many sign-in attempts. Please wait before trying again." };
const UNAVAILABLE: LoginState = { error: "Sign-in is temporarily unavailable. Please try again shortly." };

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const prisma = getDb();
  try {
    if (!(await consumeAdminLoginAttempt(await headers()))) return LIMITED;

    const rawEmail = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");
    if (rawEmail.length > 200 || password.length > PASSWORD_MAX) return FAILED;

    const email = rawEmail.trim().toLowerCase();
    if (!email || !password) return FAILED;

    const user = await prisma.adminUser.findUnique({
      where: { email },
      select: { id: true, passwordHash: true, lockedUntil: true },
    });
    const now = new Date();
    const locked = isAdminAccountLocked(user?.lockedUntil ?? null, now);

    // Keep the expensive comparison for unknown accounts to reduce account discovery by timing.
    const matches = await verifyPassword(password, user?.passwordHash ?? (await dummyHash()));
    if (!user || locked || !matches) {
      if (user && !locked) {
        // One atomic statement handles concurrent failures and resets an expired
        // lock window. SQL expressions read the pre-update row values.
        await prisma.$queryRaw<{ id: string }[]>`
          UPDATE "AdminUser"
          SET
            "failedAttempts" = CASE
              WHEN "lockedUntil" IS NOT NULL AND "lockedUntil" <= ${now} THEN 1
              ELSE "failedAttempts" + 1
            END,
            "lockedUntil" = CASE
              WHEN "lockedUntil" IS NOT NULL AND "lockedUntil" > ${now} THEN "lockedUntil"
              WHEN "lockedUntil" IS NOT NULL AND "lockedUntil" <= ${now} THEN NULL
              WHEN "failedAttempts" + 1 >= ${ADMIN_ACCOUNT_FAILURE_LIMIT} THEN ${new Date(now.getTime() + ADMIN_ACCOUNT_LOCK_MS)}
              ELSE NULL
            END
          WHERE "id" = ${user.id}
            AND ("lockedUntil" IS NULL OR "lockedUntil" <= ${now})
          RETURNING "id"
        `;
      }
      return FAILED;
    }

    // Refuse the login if a concurrent failure locked the account after password
    // verification. This conditional update and the failure update serialize on the row.
    const unlocked = await prisma.$queryRaw<{ id: string }[]>`
      UPDATE "AdminUser"
      SET "failedAttempts" = 0, "lockedUntil" = NULL, "lastLoginAt" = ${now}
      WHERE "id" = ${user.id}
        AND ("lockedUntil" IS NULL OR "lockedUntil" <= ${now})
      RETURNING "id"
    `;
    if (unlocked.length !== 1) return FAILED;

    await createSession(user.id);
  } catch (error) {
    const diagnostic = typeof error === "object" && error && "code" in error && typeof error.code === "string"
      ? error.code
      : error instanceof Error ? error.name : "unknown";
    console.error("[admin] sign-in unavailable", diagnostic);
    return UNAVAILABLE;
  }

  redirect("/b/admin");
}
