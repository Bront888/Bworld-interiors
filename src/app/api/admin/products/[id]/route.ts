import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import { guardAdminApi, isResponse, json } from "@/lib/admin-api";
import { validateProductInput, type RawProductInput } from "@/lib/catalogue-validate";
import { productHasOrders } from "@/lib/catalogue";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

// Update a product. The slug is fixed once created: orders remember products by
// slug, so changing it would break the "has this ever been ordered?" check.
export async function PATCH(req: Request, { params }: Ctx) {
  const prisma = getDb();
  const admin = await guardAdminApi(req);
  if (isResponse(admin)) return admin;
  const { id } = await params;

  const existing = await prisma.product.findUnique({ where: { id }, select: { slug: true } });
  if (!existing) return json({ error: "Product not found." }, 404);

  let body: RawProductInput;
  try {
    body = (await req.json()) as RawProductInput;
  } catch {
    return json({ error: "Invalid request." }, 400);
  }

  const result = validateProductInput({ ...(body ?? {}), slug: existing.slug });
  if (!result.ok) return json({ error: result.errors[0], errors: result.errors }, 422);
  const v = result.value;

  try {
    await prisma.product.update({
      where: { id },
      data: {
        name: v.name,
        categorySlug: v.category,
        price: v.price,
        sizes: v.sizes.length ? (v.sizes as unknown as Prisma.InputJsonValue) : Prisma.JsonNull,
        colors: v.colors.length ? (v.colors as unknown as Prisma.InputJsonValue) : Prisma.JsonNull,
        blurb: v.blurb,
        details: v.details as unknown as Prisma.InputJsonValue,
        featured: v.featured,
      },
    });
    revalidatePath("/", "layout");
    return json({ ok: true });
  } catch (err) {
    console.error("[admin] update product failed", err);
    return json({ error: "Could not save the product. Please try again." }, 500);
  }
}

// Permanently delete: only allowed for products no order has ever contained.
// Anything that has been ordered must be archived instead, so order history
// keeps making sense.
export async function DELETE(req: Request, { params }: Ctx) {
  const prisma = getDb();
  const admin = await guardAdminApi(req);
  if (isResponse(admin)) return admin;
  const { id } = await params;

  const product = await prisma.product.findUnique({ where: { id }, select: { slug: true } });
  if (!product) return json({ error: "Product not found." }, 404);

  try {
    if (await productHasOrders(product.slug)) {
      return json(
        { error: "This product appears in past orders, so it can't be deleted. Archive it instead to hide it from the shop." },
        409,
      );
    }
    await prisma.product.delete({ where: { id } }); // photos are removed with it
    revalidatePath("/", "layout");
    return json({ ok: true });
  } catch (err) {
    console.error("[admin] delete product failed", err);
    return json({ error: "Could not delete the product. Please try again." }, 500);
  }
}
