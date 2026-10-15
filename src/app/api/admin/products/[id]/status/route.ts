import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { guardAdminApi, isResponse, json } from "@/lib/admin-api";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

// Archive (hide from the shop and from checkout, keep everything) or restore.
export async function POST(req: Request, { params }: Ctx) {
  const admin = await guardAdminApi(req);
  if (isResponse(admin)) return admin;
  const { id } = await params;

  let body: { status?: unknown };
  try {
    body = (await req.json()) as { status?: unknown };
  } catch {
    return json({ error: "Invalid request." }, 400);
  }
  if (body.status !== "ACTIVE" && body.status !== "ARCHIVED") {
    return json({ error: "Status must be ACTIVE or ARCHIVED." }, 422);
  }

  try {
    await prisma.product.update({
      where: { id },
      data: { status: body.status, archivedAt: body.status === "ARCHIVED" ? new Date() : null },
    });
    revalidatePath("/", "layout");
    return json({ ok: true });
  } catch (err) {
    // P2025 = record not found
    if ((err as { code?: string }).code === "P2025") return json({ error: "Product not found." }, 404);
    console.error("[admin] status change failed", err);
    return json({ error: "Could not update the product. Please try again." }, 500);
  }
}
