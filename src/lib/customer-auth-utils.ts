import { createHmac } from "node:crypto";

export function customerAuthKey(scope: string, address: string, secret: string): string {
  return createHmac("sha256", secret).update(`${scope}:${address}`).digest("hex");
}

export function safeCustomerDestination(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return "/account";
  if (value === "/account" || value.startsWith("/account/") || value === "/checkout") return value;
  return "/account";
}
