import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import { guardAdminApi, isResponse, json } from "@/lib/admin-api";
import { parseProductStatusBody } from "@/lib/catalogue-validate";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

// Archive (hide from the shop and from checkout, keep everything) or restore.
export async function POST(req: Request, { params }: Ctx) {
  const prisma = getDb();
  const admin = await guardAdminApi(req);
  if (isResponse(admin)) return admin;
  const { id } = await params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid request." }, 400);
  }
  const status = parseProductStatusBody(body);
  if (!status) {
    return json({ error: "Status must be ACTIVE or ARCHIVED." }, 422);
  }

  try {
    await prisma.product.update({
      where: { id },
      data: { status, archivedAt: status === "ARCHIVED" ? new Date() : null },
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
