import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import { guardAdminApi, isResponse, json } from "@/lib/admin-api";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

// Remove one photo.
export async function DELETE(req: Request, { params }: Ctx) {
  const prisma = getDb();
  const admin = await guardAdminApi(req);
  if (isResponse(admin)) return admin;
  const { id } = await params;

  const result = await prisma.productImage.deleteMany({ where: { id } });
  if (result.count === 0) return json({ error: "Photo not found." }, 404);
  revalidatePath("/", "layout");
  return json({ ok: true });
}

// Make this photo the main (first) one by moving it ahead of the others.
export async function PATCH(req: Request, { params }: Ctx) {
  const prisma = getDb();
  const admin = await guardAdminApi(req);
  if (isResponse(admin)) return admin;
  const { id } = await params;

  const image = await prisma.productImage.findUnique({ where: { id }, select: { productId: true } });
  if (!image) return json({ error: "Photo not found." }, 404);

  const first = await prisma.productImage.findFirst({
    where: { productId: image.productId },
    orderBy: { position: "asc" },
    select: { position: true },
  });
  await prisma.productImage.update({ where: { id }, data: { position: (first?.position ?? 0) - 1 } });
  revalidatePath("/", "layout");
  return json({ ok: true });
}
