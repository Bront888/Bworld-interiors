import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import { guardAdminApi, isResponse, json } from "@/lib/admin-api";
import { MAX_IMAGE_BYTES, MAX_IMAGES_PER_PRODUCT, sniffImageType } from "@/lib/images";
import { imageUrl } from "@/lib/catalogue";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

// Upload one photo (multipart field "file"). The browser shrinks and re-encodes
// photos first, but nothing here trusts that: size and real file type are
// checked again on the server.
export async function POST(req: Request, { params }: Ctx) {
  const prisma = getDb();
  const admin = await guardAdminApi(req);
  if (isResponse(admin)) return admin;
  const { id } = await params;

  const product = await prisma.product.findUnique({ where: { id }, select: { id: true } });
  if (!product) return json({ error: "Product not found." }, 404);

  let file: FormDataEntryValue | null;
  try {
    file = (await req.formData()).get("file");
  } catch {
    return json({ error: "Invalid upload." }, 400);
  }
  if (!(file instanceof File)) return json({ error: "No photo was received." }, 400);
  if (file.size > MAX_IMAGE_BYTES) return json({ error: "That photo is too large (limit 2 MB after shrinking)." }, 413);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const contentType = sniffImageType(bytes);
  if (!contentType) return json({ error: "Only JPEG, PNG or WebP photos are allowed." }, 415);

  const count = await prisma.productImage.count({ where: { productId: id } });
  if (count >= MAX_IMAGES_PER_PRODUCT) {
    return json({ error: `A product can have at most ${MAX_IMAGES_PER_PRODUCT} photos.` }, 409);
  }

  const last = await prisma.productImage.findFirst({
    where: { productId: id },
    orderBy: { position: "desc" },
    select: { position: true },
  });

  const created = await prisma.productImage.create({
    data: { productId: id, contentType, data: bytes, position: (last?.position ?? -1) + 1 },
    select: { id: true },
  });
  revalidatePath("/", "layout");
  return json({ id: created.id, url: imageUrl(created.id) }, 201);
}
