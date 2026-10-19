// "__Host-" cookies must be Secure and path=/, so production only.
export const ADMIN_COOKIE = process.env.NODE_ENV === "production" ? "__Host-bw_admin" : "bw_admin";
export const CUSTOMER_AUTH_COOKIE = "bworld-customer-auth";

/** A customer auth cookie alone must never pass the admin-route middleware gate. */
export function hasAdminCookie(cookies: { has(name: string): boolean }): boolean {
  return cookies.has(ADMIN_COOKIE);
}
