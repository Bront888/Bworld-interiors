import { createHmac } from "node:crypto";

export function customerAuthKey(scope: string, address: string, secret: string): string {
  return createHmac("sha256", secret).update(`${scope}:${address}`).digest("hex");
}

export function safeCustomerDestination(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return "/account";
  if (value === "/account" || value.startsWith("/account/") || value === "/checkout") return value;
  // Order pages: "/order/" plus a reference made only of letters, digits and dashes.
  if (/^\/order\/[A-Za-z0-9-]{1,80}$/.test(value)) return value;
  return "/account";
}
