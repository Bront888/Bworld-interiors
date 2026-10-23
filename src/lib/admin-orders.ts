import "server-only";
import { Prisma, type FulfillmentStatus, type OrderStatus } from "@prisma/client";
import { getDb } from "./db";
import { fulfillmentStatuses, fulfillmentTransitionProblem } from "./fulfillment";

export { fulfillmentStatuses } from "./fulfillment";

export async function listAdminOrders(options: { query?: string; payment?: string; fulfillment?: string }) {
  const prisma = getDb();
  const query = (options.query ?? "").trim().slice(0, 120);
  const payment = ["PENDING", "PAID", "FAILED"].includes(options.payment ?? "") ? options.payment as OrderStatus : undefined;
  const fulfillment = fulfillmentStatuses.includes(options.fulfillment as FulfillmentStatus) ? options.fulfillment as FulfillmentStatus : undefined;
  const where: Prisma.OrderWhereInput = {
    ...(payment ? { status: payment } : {}),
    ...(fulfillment ? { fulfillmentStatus: fulfillment } : {}),
    ...(query ? { OR: [
      { reference: { contains: query, mode: "insensitive" } },
      { customerName: { contains: query, mode: "insensitive" } },
      { email: { contains: query, mode: "insensitive" } },
      { phone: { contains: query, mode: "insensitive" } },
    ] } : {}),
  };
  return prisma.order.findMany({
    where,
    select: { id: true, reference: true, status: true, fulfillmentStatus: true, customerName: true, email: true, total: true, createdAt: true, paidAt: true },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
}

export async function getAdminOrder(reference: string) {
  const prisma = getDb();
  return prisma.order.findUnique({
    where: { reference },
    include: { fulfillmentEvents: { orderBy: { createdAt: "desc" }, include: { adminUser: { select: { email: true, name: true } } } } },
  });
}

export async function changeFulfillmentStatus(reference: string, adminUserId: string, to: FulfillmentStatus) {
  const prisma = getDb();
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { reference }, select: { id: true, status: true, fulfillmentStatus: true } });
    if (!order) return { kind: "not_found" as const };
    const problem = fulfillmentTransitionProblem(order.status, order.fulfillmentStatus, to);
    if (problem) return { kind: "invalid" as const, message: problem };

    const update = await tx.order.updateMany({
      where: { id: order.id, status: order.status, fulfillmentStatus: order.fulfillmentStatus },
      data: { fulfillmentStatus: to },
    });
    if (update.count !== 1) return { kind: "conflict" as const };
    await tx.orderFulfillmentEvent.create({ data: { orderId: order.id, adminUserId, fromStatus: order.fulfillmentStatus, toStatus: to } });
    return { kind: "ok" as const, from: order.fulfillmentStatus, to };
  });
}
