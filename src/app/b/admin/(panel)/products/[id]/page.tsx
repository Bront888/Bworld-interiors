import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdminProduct } from "@/lib/admin-catalogue";
import { imageUrl } from "@/lib/catalogue";
import ProductForm from "@/components/admin/ProductForm";
import ProductRowActions from "@/components/admin/ProductRowActions";

export const metadata: Metadata = { title: "Edit product" };
export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; photos?: string }>;
};

export default async function EditProductPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { saved, photos } = await searchParams;

  if (!/^[a-z0-9]{10,40}$/i.test(id)) notFound();
  const product = await getAdminProduct(id);
  if (!product) notFound();

  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/b/admin/products">Products</Link>
        <span>/</span>
        <span aria-current="page">{product.name}</span>
      </nav>

      <div className="section-head">
        <div>
          <h1 className="display">{product.name}</h1>
          <p className="muted">
            {product.status === "ACTIVE" ? "Visible in the shop." : "Archived: hidden from the shop and can't be bought."}
          </p>
        </div>
        <ProductRowActions id={product.id} name={product.name} status={product.status} redirectTo="/b/admin/products" />
      </div>

      {saved && (
        <p className="notice admin-gap" role="status">
          Product created.
        </p>
      )}
      {photos === "failed" && (
        <p className="error admin-gap" role="alert">
          The product was created, but some photos didn&apos;t upload. Add them again below.
        </p>
      )}

      <ProductForm
        initial={{
          id: product.id,
          slug: product.slug,
          name: product.name,
          category: product.category,
          price: String(product.price),
          sizes: (product.sizes ?? []).map((s) => ({ label: s.label, price: String(s.price) })),
          colors: (product.colors ?? []).map((c) => ({ name: c.name, hex: c.hex })),
          blurb: product.blurb,
          details: product.details.join("\n"),
          featured: !!product.featured,
          images: product.imageIds.map((imageId) => ({ id: imageId, url: imageUrl(imageId) })),
        }}
      />
    </>
  );
}
