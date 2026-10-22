import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import { guardAdminApi, isResponse, json } from "@/lib/admin-api";
import { validateProductInput, type RawProductInput } from "@/lib/catalogue-validate";

export const dynamic = "force-dynamic";

// Create a product. Photos are uploaded afterwards, one request per photo.
export async function POST(req: Request) {
  const prisma = getDb();
  const admin = await guardAdminApi(req);
  if (isResponse(admin)) return admin;

  let body: RawProductInput;
  try {
    body = (await req.json()) as RawProductInput;
  } catch {
    return json({ error: "Invalid request." }, 400);
  }

  const result = validateProductInput(body ?? {});
  if (!result.ok) return json({ error: result.errors[0], errors: result.errors }, 422);
  const v = result.value;

  try {
    const created = await prisma.product.create({
      data: {
        slug: v.slug,
        name: v.name,
        categorySlug: v.category,
        price: v.price,
        sizes: v.sizes.length ? (v.sizes as unknown as Prisma.InputJsonValue) : Prisma.JsonNull,
        colors: v.colors.length ? (v.colors as unknown as Prisma.InputJsonValue) : Prisma.JsonNull,
        blurb: v.blurb,
        details: v.details as unknown as Prisma.InputJsonValue,
        featured: v.featured,
      },
      select: { id: true },
    });
    revalidatePath("/", "layout");
    return json({ id: created.id }, 201);
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return json({ error: "Another product already uses that web address (slug). Change it and try again." }, 409);
    }
    console.error("[admin] create product failed", err);
    return json({ error: "Could not save the product. Please try again." }, 500);
  }
}
