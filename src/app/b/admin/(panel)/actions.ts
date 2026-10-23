"use server";

import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { getDb } from "@/lib/db";
import { destroyOtherSessions, destroySession, requireAdmin } from "@/lib/admin-auth";
import { hashPassword, passwordProblem, PASSWORD_MAX, verifyPassword } from "@/lib/password";

export type FormState = { error?: string; ok?: string };

export async function logoutAction() {
  await destroySession();
  redirect("/b/admin/login");
}

// Server actions are public endpoints: each one checks the session itself.
export async function changePasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const prisma = getDb();
  const admin = await requireAdmin();

  const current = String(formData.get("current") ?? "").slice(0, PASSWORD_MAX);
  const next = String(formData.get("next") ?? "").slice(0, PASSWORD_MAX + 1);
  const confirm = String(formData.get("confirm") ?? "").slice(0, PASSWORD_MAX + 1);

  const user = await prisma.adminUser.findUnique({ where: { id: admin.id } });
  if (!user || !(await verifyPassword(current, user.passwordHash))) {
    return { error: "Your current password is incorrect." };
  }
  if (next !== confirm) return { error: "The new passwords don't match." };
  const problem = passwordProblem(next, user.email);
  if (problem) return { error: problem };

  await prisma.adminUser.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(next) } });
  await destroyOtherSessions(user.id); // anyone else signed in as you is signed out
  return { ok: "Password changed. Other devices have been signed out." };
}

export async function createAdminAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const prisma = getDb();
  await requireAdmin();

  const email = String(formData.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const name = String(formData.get("name") ?? "").trim().slice(0, 100) || null;
  const password = String(formData.get("password") ?? "").slice(0, PASSWORD_MAX + 1);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address." };
  const problem = passwordProblem(password, email);
  if (problem) return { error: problem };

  try {
    await prisma.adminUser.create({ data: { email, name, passwordHash: await hashPassword(password) } });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return { error: "An admin with that email already exists." };
    }
    console.error("[admin] create admin failed", err);
    return { error: "Could not create the account. Please try again." };
  }
  return { ok: `Admin account created for ${email}. Share the password with them privately.` };
}
