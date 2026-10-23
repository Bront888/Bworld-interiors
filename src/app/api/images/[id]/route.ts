import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

// Public: product photos are shown on the storefront. Ids are random and a
// photo's bytes never change (replacing a photo creates a new id), so browsers
// and CDNs may cache them for a long time.
export async function GET(_req: Request, { params }: Ctx) {
  const prisma = getDb();
  const { id } = await params;
  if (!/^[a-z0-9]{10,40}$/i.test(id)) return new Response("Not found", { status: 404 });

  const image = await prisma.productImage.findUnique({
    where: { id },
    select: { data: true, contentType: true },
  });
  if (!image) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(image.data), {
    headers: {
      "Content-Type": image.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
