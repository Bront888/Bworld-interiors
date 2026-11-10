// Customer inactivity timeout (owner requirement, 2026-11-06): a signed-in customer is
// signed out after 24 hours with no request to the site.
//
// The proxy refreshes an httpOnly "last active" cookie on every request from a signed-in
// customer. The cookie's own lifetime is the timeout, so the browser drops it once the
// customer has been idle for 24 hours. The proxy also checks the timestamp inside it, in case
// a browser keeps an expired cookie. A customer session with no valid activity cookie is
// signed out.

export const CUSTOMER_ACTIVITY_COOKIE = "bworld-customer-active";
export const CUSTOMER_INACTIVITY_LIMIT_MS = 24 * 60 * 60 * 1000;
export const CUSTOMER_INACTIVITY_LIMIT_SECONDS = CUSTOMER_INACTIVITY_LIMIT_MS / 1000;

/** True when the session must end: no activity record, an unreadable one, or one older than the limit. */
export function isCustomerInactive(lastActive: string | undefined, now: number): boolean {
  if (!lastActive || !/^\d{1,16}$/.test(lastActive)) return true;
  const at = Number(lastActive);
  // A timestamp far in the future is not trusted to extend the session.
  if (at > now + 5 * 60 * 1000) return true;
  return now - at >= CUSTOMER_INACTIVITY_LIMIT_MS;
}

export function customerActivityCookie(now: number) {
  return {
    name: CUSTOMER_ACTIVITY_COOKIE,
    value: String(now),
    options: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      path: "/",
      maxAge: CUSTOMER_INACTIVITY_LIMIT_SECONDS,
    },
  };
}
