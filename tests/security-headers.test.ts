import assert from "node:assert/strict";
import test from "node:test";
import nextConfig from "../next.config";
import { CONTENT_SECURITY_POLICY_REPORT_ONLY, getSecurityHeaders } from "../src/lib/security-headers";

test("global security headers deny framing and disable unused device features", () => {
  const headers = new Map(getSecurityHeaders(false).map(({ key, value }) => [key, value]));
  assert.equal(headers.get("X-Frame-Options"), "DENY");
  assert.equal(headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(headers.get("Permissions-Policy"), "camera=(), microphone=(), geolocation=()");
  assert.equal(headers.has("Strict-Transport-Security"), false);
});

test("CSP report-only policy blocks unneeded capabilities while preserving local assets", () => {
  assert.match(CONTENT_SECURITY_POLICY_REPORT_ONLY, /default-src 'self'/);
  assert.match(CONTENT_SECURITY_POLICY_REPORT_ONLY, /object-src 'none'/);
  assert.match(CONTENT_SECURITY_POLICY_REPORT_ONLY, /frame-ancestors 'none'/);
  assert.match(CONTENT_SECURITY_POLICY_REPORT_ONLY, /img-src 'self' data: blob:/);
  assert.match(CONTENT_SECURITY_POLICY_REPORT_ONLY, /connect-src 'self' https:\/\/\*\.supabase\.co/);
  assert.equal(CONTENT_SECURITY_POLICY_REPORT_ONLY.includes("'unsafe-eval'"), false);
});

test("production security headers add HSTS", () => {
  const headers = new Map(getSecurityHeaders(true).map(({ key, value }) => [key, value]));
  assert.equal(headers.get("Strict-Transport-Security"), "max-age=31536000");
});

test("Next applies shared security headers across routes and keeps admin cache controls", async () => {
  const configured = await nextConfig.headers?.();
  assert.ok(configured);
  const global = configured.find(({ source }) => source === "/:path*");
  const admin = configured.find(({ source }) => source === "/b/admin/:path*");
  assert.ok(global?.headers.some(({ key }) => key === "Content-Security-Policy-Report-Only"));
  assert.equal(global?.headers.some(({ key }) => key === "Content-Security-Policy"), false);
  assert.ok(admin?.headers.some(({ key, value }) => key === "Cache-Control" && value === "no-store, max-age=0"));
});
