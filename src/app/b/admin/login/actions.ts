"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { createSession } from "@/lib/admin-auth";
import { consumeAdminLoginAttempt } from "@/lib/admin-rate-limit";
import { dummyHash, PASSWORD_MAX, verifyPassword } from "@/lib/password";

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

    const user = await prisma.adminUser.findUnique({ where: { email } });

    // Do the same expensive comparison for unknown accounts to reduce account discovery by timing.
    const matches = await verifyPassword(password, user?.passwordHash ?? (await dummyHash()));
    if (!user || !matches) return FAILED;

    await prisma.adminUser.update({
      where: { id: user.id },
      data: { failedAttempts: 0, lockedUntil: null, lastLoginAt: new Date() },
    });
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
