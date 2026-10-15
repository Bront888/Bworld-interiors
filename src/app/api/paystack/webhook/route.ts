import { NextResponse } from "next/server";
import { isValidWebhookSignature } from "@/lib/paystack";
import { markOrderPaid } from "@/lib/orders";

export const dynamic = "force-dynamic";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

// Paystack calls this URL after a payment. Set it in your dashboard:
// Settings → API Keys & Webhooks → Webhook URL = https://YOUR-DOMAIN/api/paystack/webhook
export async function POST(req: Request) {
  // The signature is computed over the RAW body, so read it as text first.
  const raw = await req.text();

  if (!isValidWebhookSignature(raw, req.headers.get("x-paystack-signature"))) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let event: unknown;
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Bad payload" }, { status: 400 });
  }
  if (!isRecord(event)) return NextResponse.json({ error: "Bad payload" }, { status: 400 });

  if (event.event === "charge.success") {
    const data = event.data;
    if (
      !isRecord(data) ||
      data.status !== "success" ||
      typeof data.reference !== "string" ||
      !Number.isSafeInteger(data.amount) ||
      data.currency !== "NGN"
    ) {
      return NextResponse.json({ error: "Invalid payment event" }, { status: 400 });
    }
    await markOrderPaid(data.reference, {
      status: data.status,
      reference: data.reference,
      amount: data.amount as number,
      currency: data.currency,
    });
  }

  // Unknown references and unrelated signed events are acknowledged without mutation.
  return NextResponse.json({ received: true });
}
