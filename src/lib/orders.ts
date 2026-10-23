import "server-only";
import { getDb } from "./db";
import { isSuccessfulPaystackPayment, type PaystackPaymentEvidence } from "./payment-integrity";

export type OrderItem = {
  slug: string;
  name: string;
  size?: string | null;
  color?: string | null;
  unitPrice: number;
  qty: number;
};

export type VerifiedPaystackTransaction = PaystackPaymentEvidence;

/**
 * Marks an order PAID only when a verified Paystack result matches the order.
 * Conditional updates make webhook/return retries idempotent; valid success
 * evidence can recover an order marked FAILED by an earlier failure response.
 */
export async function markOrderPaid(reference: string, transaction: VerifiedPaystackTransaction) {
  const prisma = getDb();
  const order = await prisma.order.findUnique({ where: { reference } });
  if (!order) return null;

  const matches = isSuccessfulPaystackPayment(order.reference, order.total, transaction);

  if (!matches) {
    console.error("[orders] payment verification did not match the stored order.");
    return order;
  }
  if (order.status === "PAID") return order;

  await prisma.order.updateMany({
    where: { reference, status: { in: ["PENDING", "FAILED"] } },
    data: { status: "PAID", paidAt: new Date() },
  });
  return prisma.order.findUnique({ where: { reference } });
}

export async function markOrderFailed(reference: string) {
  const prisma = getDb();
  await prisma.order.updateMany({
    where: { reference, status: "PENDING" },
    data: { status: "FAILED" },
  });
}
