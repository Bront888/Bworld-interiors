import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "./db";
import { ADMIN_COOKIE } from "./admin-cookie";

// Session design: the browser holds a random token in an httpOnly cookie; the
// database holds only its SHA-256 hash, so a database leak cannot be replayed as
// a login. Every admin page, server action and admin API calls getAdmin()/
// requireAdmin() itself: hiding links is never the access control.

const SESSION_DAYS = 7;
const production = process.env.NODE_ENV === "production";
const COOKIE_NAME = ADMIN_COOKIE;

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

export type AdminIdentity = { id: string; email: string; name: string | null };

export async function createSession(userId: string): Promise<void> {
  const prisma = getDb();
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  await prisma.adminSession.create({ data: { tokenHash: sha256(token), userId, expiresAt } });
  // Opportunistic housekeeping so the table doesn't grow forever.
  await prisma.adminSession.deleteMany({ where: { expiresAt: { lt: new Date() } } });

  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: production,
    sameSite: "strict",
    path: "/",
    expires: expiresAt,
  });
}

/** The signed-in admin for this request, or null. Cached per request. */
export const getAdmin = cache(async (): Promise<AdminIdentity | null> => {
  const prisma = getDb();
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token || token.length > 200) return null;

  const session = await prisma.adminSession.findUnique({
    where: { tokenHash: sha256(token) },
    include: { user: { select: { id: true, email: true, name: true } } },
  });
  if (!session || session.expiresAt <= new Date()) return null;
  return session.user;
});

export async function requireAdmin(): Promise<AdminIdentity> {
  const admin = await getAdmin();
  if (!admin) redirect("/b/admin/login");
  return admin;
}

export async function destroySession(): Promise<void> {
  const prisma = getDb();
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (token) await prisma.adminSession.deleteMany({ where: { tokenHash: sha256(token) } });
  store.delete(COOKIE_NAME);
}

/** Sign out every other device/browser (used after a password change). */
export async function destroyOtherSessions(userId: string): Promise<void> {
  const prisma = getDb();
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  await prisma.adminSession.deleteMany({
    where: { userId, ...(token ? { tokenHash: { not: sha256(token) } } : {}) },
  });
}

/**
 * Extra guard for admin JSON/upload endpoints: browsers always send Origin on
 * cross-site POST/PATCH/DELETE, so a mismatch means a forged request.
 */
export function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    return !!host && new URL(origin).host === host;
  } catch {
    return false;
  }
}
