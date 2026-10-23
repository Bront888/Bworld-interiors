import "server-only";
import { getDb } from "./db";
import { getClientAddress } from "./admin-rate-limit";
import { customerAuthKey } from "./customer-auth-utils";

const RETENTION_MS = 24 * 60 * 60 * 1000;

export async function consumeCustomerAuthAttempt(
  headers: Pick<Headers, "get">,
  scope: "login" | "register" | "recover",
): Promise<boolean> {
  const address = getClientAddress(headers);
  // Supabase Auth remains the authentication authority. Until the hosting proxy
  // is explicitly trusted, avoid a shared "unknown" bucket that one client can exhaust.
  if (!address) return true;

  const prisma = getDb();
  const secret = process.env.RATE_LIMIT_SECRET?.trim() ||
    (process.env.NODE_ENV === "production" ? undefined : process.env.DATABASE_URL);
  if (!secret) throw new Error("Customer authentication throttle is not configured.");

  const windowMs = scope === "login" ? 15 * 60 * 1000 : 60 * 60 * 1000;
  const maximum = scope === "login" ? 10 : 6;
  const now = new Date();
  const windowStart = new Date(now.getTime() - windowMs);
  const keyHash = customerAuthKey(`customer-${scope}`, address, secret);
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

  return rows[0]?.attempts > 0 && rows[0].attempts <= maximum;
}
