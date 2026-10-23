import "server-only";
import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { getDb } from "./db";

export const ADMIN_LOGIN_WINDOW_MS = 15 * 60 * 1000;
export const ADMIN_LOGIN_MAX_ATTEMPTS = 10;
const RETENTION_MS = 24 * 60 * 60 * 1000;

/**
 * Proxy IP headers are attacker-controlled unless the hosting edge is known to
 * overwrite them and direct origin access is blocked. Fail closed by default;
 * enable TRUST_PROXY_IP_HEADERS only after verifying that host-level contract.
 */
export function getClientAddress(headers: Pick<Headers, "get">): string {
  if (process.env.TRUST_PROXY_IP_HEADERS !== "true") return "unknown";

  const cloudflareIp = headers.get("cf-connecting-ip")?.trim();
  if (cloudflareIp && isIP(cloudflareIp)) return cloudflareIp.toLowerCase();

  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp && isIP(realIp)) return realIp.toLowerCase();

  // Only trust the first address when the configured proxy guarantees that it
  // removes client-supplied X-Forwarded-For values before forwarding the request.
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded && isIP(forwarded) ? forwarded.toLowerCase() : "unknown";
}

/** Keep raw IP addresses out of the rate-limit table. */
export function hashClientAddress(address: string, secret: string): string {
  return createHmac("sha256", secret).update(address).digest("hex");
}

export function isAdminLoginAttemptAllowed(attempts: number): boolean {
  return Number.isSafeInteger(attempts) && attempts > 0 && attempts <= ADMIN_LOGIN_MAX_ATTEMPTS;
}

/** Atomically consume a shared Postgres-backed login attempt for this client IP. */
export async function consumeAdminLoginAttempt(headers: Pick<Headers, "get">): Promise<boolean> {
  const prisma = getDb();
  const secret = process.env.RATE_LIMIT_SECRET ??
    (process.env.NODE_ENV === "production" ? undefined : process.env.DATABASE_URL);
  if (!secret) throw new Error("Admin login throttle is not configured.");

  const now = new Date();
  const windowStart = new Date(now.getTime() - ADMIN_LOGIN_WINDOW_MS);
  const keyHash = hashClientAddress(getClientAddress(headers), secret);
  const rows = await prisma.$queryRaw<{ attempts: number }[]>`
    INSERT INTO "AdminLoginRateLimit" ("keyHash", "attempts", "windowStartedAt", "updatedAt")
    VALUES (${keyHash}, 1, ${now}, ${now})
    ON CONFLICT ("keyHash") DO UPDATE
    SET "attempts" = CASE
          WHEN "AdminLoginRateLimit"."windowStartedAt" <= ${windowStart} THEN 1
          ELSE "AdminLoginRateLimit"."attempts" + 1
        END,
        "windowStartedAt" = CASE
          WHEN "AdminLoginRateLimit"."windowStartedAt" <= ${windowStart} THEN ${now}
          ELSE "AdminLoginRateLimit"."windowStartedAt"
        END,
        "updatedAt" = ${now}
    RETURNING "attempts"
  `;

  // Keep only short-lived pseudonymous IP buckets.
  await prisma.$executeRaw`
    DELETE FROM "AdminLoginRateLimit"
    WHERE "updatedAt" < ${new Date(now.getTime() - RETENTION_MS)}
  `;

  return isAdminLoginAttemptAllowed(rows[0]?.attempts ?? Number.MAX_SAFE_INTEGER);
}
