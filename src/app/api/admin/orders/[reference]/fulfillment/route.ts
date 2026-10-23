import { guardAdminApi, isResponse, json } from "@/lib/admin-api";
import { changeFulfillmentStatus } from "@/lib/admin-orders";
import { fulfillmentStatuses } from "@/lib/fulfillment";
import type { FulfillmentStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: Promise<{ reference: string }> }) {
  const admin = await guardAdminApi(req);
  if (isResponse(admin)) return admin;
  let body: unknown;
  try { body = await req.json(); } catch { return json({ error: "Invalid request." }, 400); }
  if (!body || typeof body !== "object" || !("status" in body) || typeof body.status !== "string" || !fulfillmentStatuses.includes(body.status as FulfillmentStatus)) {
    return json({ error: "Choose a valid order status." }, 400);
  }
  const { reference } = await params;
  const result = await changeFulfillmentStatus(reference, admin.id, body.status as FulfillmentStatus);
  if (result.kind === "not_found") return json({ error: "Order not found." }, 404);
  if (result.kind === "invalid") return json({ error: result.message }, 409);
  if (result.kind === "conflict") return json({ error: "The order changed. Refresh and try again." }, 409);
  return json({ status: result.to });
}
