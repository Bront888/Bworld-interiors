import Link from "next/link";
import type { Metadata } from "next";
import { listAdminProducts } from "@/lib/admin-catalogue";
import { fromPrice, getCategory } from "@/lib/products";
import { naira } from "@/lib/config";
import ProductRowActions from "@/components/admin/ProductRowActions";

export const metadata: Metadata = { title: "Products" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<{ status?: string }>;

export default async function AdminProducts({ searchParams }: { searchParams: SearchParams }) {
  const { status } = await searchParams;
  const filter = status === "ACTIVE" || status === "ARCHIVED" ? status : undefined;
  const products = await listAdminProducts(filter);

  return (
    <>
      <div className="section-head">
        <h1 className="display">Products</h1>
        <Link href="/b/admin/products/new" className="btn btn-primary">
          + Add a product
        </Link>
      </div>

      <div className="chips filter-row" role="navigation" aria-label="Filter by status">
        <Link href="/b/admin/products" className={`chip ${!filter ? "is-active" : ""}`}>
          All
        </Link>
        <Link href="/b/admin/products?status=ACTIVE" className={`chip ${filter === "ACTIVE" ? "is-active" : ""}`}>
          For sale
        </Link>
        <Link href="/b/admin/products?status=ARCHIVED" className={`chip ${filter === "ARCHIVED" ? "is-active" : ""}`}>
          Archived
        </Link>
      </div>

      {products.length === 0 ? (
        <div className="glass panel empty">
          <h2 className="display">{filter === "ARCHIVED" ? "Nothing archived" : "No products yet"}</h2>
          <p className="muted">
            {filter === "ARCHIVED"
              ? "Archived products are hidden from the shop but kept, so past orders stay accurate."
              : "Add your first product to start selling."}
          </p>
          {!filter && (
            <Link href="/b/admin/products/new" className="btn btn-primary">
              Add a product
            </Link>
          )}
        </div>
      ) : (
        <ul className="admin-list">
          {products.map((p) => (
            <li key={p.id} className={`glass admin-row ${p.status === "ARCHIVED" ? "is-archived" : ""}`}>
              <div className="admin-thumb">
                {p.images[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.images[0]} alt="" loading="lazy" decoding="async" />
                ) : (
                  <span aria-hidden="true">No photo</span>
                )}
              </div>
              <div className="admin-row-main">
                <Link href={`/b/admin/products/${p.id}`} className="admin-row-title">
                  {p.name}
                </Link>
                <p className="muted small">
                  {getCategory(p.category)?.name ?? p.category} · {p.sizes && p.sizes.length > 1 ? "from " : ""}
                  {naira(fromPrice(p))}
                  {p.sizes ? ` · ${p.sizes.length} sizes` : ""}
                  {p.colors ? ` · ${p.colors.length} colours` : ""}
                </p>
              </div>
              <span className={`status ${p.status === "ACTIVE" ? "status-paid" : "status-pending"}`}>
                {p.status === "ACTIVE" ? "For sale" : "Archived"}
              </span>
              <ProductRowActions id={p.id} name={p.name} status={p.status} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
