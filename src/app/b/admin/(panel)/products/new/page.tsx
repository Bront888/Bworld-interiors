import type { Metadata } from "next";
import Link from "next/link";
import ProductForm from "@/components/admin/ProductForm";

export const metadata: Metadata = { title: "Add a product" };

export default function NewProductPage() {
  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/b/admin/products">Products</Link>
        <span>/</span>
        <span aria-current="page">New</span>
      </nav>
      <h1 className="display admin-title">Add a product</h1>
      <ProductForm
        initial={{
          slug: "",
          name: "",
          category: "",
          price: "",
          sizes: [],
          colors: [],
          blurb: "",
          details: "",
          featured: false,
          images: [],
        }}
      />
    </>
  );
}
