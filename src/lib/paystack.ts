import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

const BASE = "https://api.paystack.co";

function secret(): string {
  // Trim: a key pasted into the Cloudflare dashboard with a trailing space or newline is rejected by Paystack.
  const key = process.env.PAYSTACK_SECRET_KEY?.trim();
  if (!key) throw new Error("PAYSTACK_SECRET_KEY is not set");
  return key;
}

/** Non-secret description of the configured key, safe for logs. */
export function paystackKeyKind(): "missing" | "test" | "live" | "unexpected-format" {
  const key = process.env.PAYSTACK_SECRET_KEY?.trim();
  if (!key) return "missing";
  if (key.startsWith("sk_test_")) return "test";
  if (key.startsWith("sk_live_")) return "live";
  return "unexpected-format";
}

type InitResponse = {
  status: boolean;
  message: string;
  data?: { authorization_url: string; access_code: string; reference: string };
};

type CustomerResponse = {
  status: boolean;
  message: string;
  data?: { customer_code: string };
};

type VerifyResponse = {
  status: boolean;
  message: string;
  data?: { status: string; reference: string; amount: number; currency: string };
};

/** Keep Paystack customer details aligned with the information entered at checkout. */
export async function syncPaystackCustomer(args: {
  email: string;
  name: string;
  phone: string;
}) {
  const headers = {
    Authorization: `Bearer ${secret()}`,
    "Content-Type": "application/json",
  };
  const nameParts = args.name.trim().split(/\s+/);
  const customerDetails = {
    first_name: nameParts[0],
    ...(nameParts.length > 1 ? { last_name: nameParts.slice(1).join(" ") } : {}),
    phone: args.phone,
  };
  const customerUrl = `${BASE}/customer/${encodeURIComponent(args.email)}`;
  const lookup = await fetch(customerUrl, { headers, cache: "no-store" });

  if (lookup.ok) {
    const existing = (await lookup.json()) as CustomerResponse;
    const customerCode = existing.data?.customer_code;
    if (!existing.status || !customerCode) throw new Error("Paystack customer lookup failed");

    const update = await fetch(`${BASE}/customer/${encodeURIComponent(customerCode)}`, {
      method: "PUT",
      headers,
      body: JSON.stringify(customerDetails),
      cache: "no-store",
    });
    const updated = (await update.json()) as CustomerResponse;
    if (!update.ok || !updated.status) throw new Error(updated.message || "Paystack customer update failed");
    return;
  }

  if (lookup.status !== 404) throw new Error("Paystack customer lookup failed");

  const create = await fetch(`${BASE}/customer`, {
    method: "POST",
    headers,
    body: JSON.stringify({ email: args.email, ...customerDetails }),
    cache: "no-store",
  });
  const created = (await create.json()) as CustomerResponse;
  if (create.ok && created.status) return;

  // Another checkout may create this email after the lookup.
  const retryLookup = await fetch(customerUrl, { headers, cache: "no-store" });
  if (!retryLookup.ok) throw new Error(created.message || "Paystack customer creation failed");
  const existing = (await retryLookup.json()) as CustomerResponse;
  const customerCode = existing.data?.customer_code;
  if (!existing.status || !customerCode) throw new Error("Paystack customer lookup failed");

  const update = await fetch(`${BASE}/customer/${encodeURIComponent(customerCode)}`, {
    method: "PUT",
    headers,
    body: JSON.stringify(customerDetails),
    cache: "no-store",
  });
  const updated = (await update.json()) as CustomerResponse;
  if (!update.ok || !updated.status) throw new Error(updated.message || "Paystack customer update failed");
}
/** amountKobo: Paystack works in the lowest currency unit (₦1 = 100 kobo). */
export async function initializeTransaction(args: {
  email: string;
  amountKobo: number;
  reference: string;
  callbackUrl: string;
  metadata?: Record<string, unknown>;
}) {
  const res = await fetch(`${BASE}/transaction/initialize`, {
    method: "POST",
    headers: { Authorization: `Bearer ${secret()}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      email: args.email,
      amount: args.amountKobo,
      currency: "NGN",
      reference: args.reference,
      callback_url: args.callbackUrl,
      metadata: args.metadata,
    }),
    cache: "no-store",
  });
  const json = (await res.json().catch(() => ({ status: false, message: "non-JSON response" }))) as InitResponse;
  if (!res.ok || !json.status || !json.data) {
    throw new Error(`Paystack initialize failed (HTTP ${res.status}): ${json.message || "no message"}`);
  }
  return json.data;
}

export async function verifyTransaction(reference: string) {
  const res = await fetch(`${BASE}/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${secret()}` },
    cache: "no-store",
  });
  const json = (await res.json()) as VerifyResponse;
  if (!res.ok || !json.status || !json.data) {
    throw new Error(json.message || "Paystack verify failed");
  }
  return json.data;
}

/** Validates the x-paystack-signature header against the raw request body. */
export function isValidWebhookSignature(rawBody: string, signature: string | null): boolean {
  if (!signature) return false;
  const expected = createHmac("sha512", secret()).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}
