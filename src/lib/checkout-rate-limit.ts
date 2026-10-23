import "server-only";
import { getDb } from "./db";
import { getClientAddress } from "./admin-rate-limit";
import { customerAuthKey } from "./customer-auth-utils";

export const CHECKOUT_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
export const CHECKOUT_RATE_LIMIT_MAX_ATTEMPTS = 20;
const RETENTION_MS = 24 * 60 * 60 * 1000;

/** Reject invalid, zero, or over-budget attempt counts. */
export function isCheckoutAttemptAllowed(attempts: number): boolean {
  return Number.isSafeInteger(attempts) &&
    attempts > 0 &&
    attempts <= CHECKOUT_RATE_LIMIT_MAX_ATTEMPTS;
}

/**
 * Consume a shared PostgreSQL-backed checkout budget for a trusted client IP.
 * IP addresses are HMACed before storage. When no trusted address is available,
 * skip the IP bucket rather than sharing one global "unknown" bucket that any
 * visitor could exhaust. Public deployment must configure trusted Cloudflare
 * IP handling after edge sanitization and direct-origin blocking are verified.
 *
 * CustomerAuthRateLimit is reused as the existing shared rate-limit bucket table;
 * the HMAC scope prevents checkout keys colliding with customer-auth buckets.
 */
export async function consumeCheckoutAttempt(headers: Pick<Headers, "get">): Promise<boolean> {
  const address = getClientAddress(headers);
  if (!address) return true;

  const secret = process.env.RATE_LIMIT_SECRET?.trim() ||
    (process.env.NODE_ENV === "production" ? undefined : process.env.DATABASE_URL);
  if (!secret) throw new Error("Checkout throttle is not configured.");

  const prisma = getDb();
  const now = new Date();
  const windowStart = new Date(now.getTime() - CHECKOUT_RATE_LIMIT_WINDOW_MS);
  const keyHash = customerAuthKey("checkout", address, secret);
  const rows = await prisma.$queryRaw<{ attempts: number }[]>`
    INSERT INTO "CustomerAuthRateLimit" ("keyHash", "attempts", "windowStartedAt", "updatedAt")
    VALUES (${keyHash}, 1, ${now}, ${now})
    ON CONFLICT ("keyHash") DO UPDATE
    SET "attempts" = CASE
          WHEN "CustomerAuthRateLimit"."windowStartedAt" <= ${windowStart} THEN 1
          ELSE "CustomerAuthRateLimit"."attempts" + 1
        END,
        "windowStartedAt" = CASE
          WHEN "CustomerAuthRateLimit"."windowStartedAt" <= ${windowStart} THEN ${now}
          ELSE "CustomerAuthRateLimit"."windowStartedAt"
        END,
        "updatedAt" = ${now}
    RETURNING "attempts"
  `;

  await prisma.$executeRaw`
    DELETE FROM "CustomerAuthRateLimit"
    WHERE "updatedAt" < ${new Date(now.getTime() - RETENTION_MS)}
  `;

  return isCheckoutAttemptAllowed(rows[0]?.attempts ?? Number.MAX_SAFE_INTEGER);
}
