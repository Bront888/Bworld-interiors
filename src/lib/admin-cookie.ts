// The admin session cookie name, shared by server code and the edge middleware
// (which cannot import server-only modules). "__Host-" cookies must be Secure
// and path=/, so they only work over HTTPS: production only.
export const ADMIN_COOKIE = process.env.NODE_ENV === "production" ? "__Host-bw_admin" : "bw_admin";
