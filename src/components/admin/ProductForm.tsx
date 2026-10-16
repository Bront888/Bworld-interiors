"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { categories } from "@/lib/products";
import { slugify, LIMITS } from "@/lib/catalogue-validate";
import { MAX_IMAGE_BYTES, MAX_IMAGES_PER_PRODUCT } from "@/lib/images";

export type FormImage = { id: string; url: string };

export type ProductFormInitial = {
  id?: string; // present when editing
  slug: string;
  name: string;
  category: string;
  price: string;
  sizes: { label: string; price: string }[];
  colors: { name: string; hex: string }[];
  blurb: string;
  details: string; // one per line
  featured: boolean;
  images: FormImage[];
};

type Queued = { key: string; file: File; preview: string };

const MAX_DIMENSION = 1600;

/**
 * Shrinks and re-encodes a photo in the browser. Phone photos are often 5-10 MB,
 * and re-encoding also strips hidden metadata such as GPS location.
 */
async function shrinkImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser can't process photos.");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  for (const type of ["image/webp", "image/jpeg"]) {
    for (const quality of [0.86, 0.72, 0.58]) {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
      // Some browsers silently fall back to PNG when they can't encode `type`.
      if (blob && blob.type === type && blob.size <= MAX_IMAGE_BYTES) return blob;
    }
  }
  throw new Error("That photo is too detailed to shrink enough. Try a smaller one.");
}

const emptySize = () => ({ label: "", price: "" });
const emptyColor = () => ({ name: "", hex: "#d8c3a5" });

export default function ProductForm({ initial }: { initial: ProductFormInitial }) {
  const router = useRouter();
  const editing = !!initial.id;

  const [name, setName] = useState(initial.name);
  const [slug, setSlug] = useState(initial.slug);
  const [slugTouched, setSlugTouched] = useState(editing);
  const [category, setCategory] = useState(initial.category);
  const [price, setPrice] = useState(initial.price);
  const [sizes, setSizes] = useState(initial.sizes);
  const [colors, setColors] = useState(initial.colors);
  const [blurb, setBlurb] = useState(initial.blurb);
  const [details, setDetails] = useState(initial.details);
  const [featured, setFeatured] = useState(initial.featured);
  const [images, setImages] = useState<FormImage[]>(initial.images);
  const [queued, setQueued] = useState<Queued[]>([]);

  const [saving, setSaving] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  // Release preview URLs when the page goes away.
  const queuedRef = useRef<Queued[]>([]);
  queuedRef.current = queued;
  useEffect(() => () => queuedRef.current.forEach((q) => URL.revokeObjectURL(q.preview)), []);

  const hasSizes = sizes.length > 0;
  const photoCount = images.length + queued.length;
  const cheapest = useMemo(() => {
    const nums = sizes.map((s) => Number(s.price.replace(/[₦,\s]/g, ""))).filter((n) => Number.isFinite(n) && n > 0);
    return nums.length ? Math.min(...nums) : null;
  }, [sizes]);

  function onNameChange(value: string) {
    setName(value);
    if (!slugTouched) setSlug(slugify(value));
  }

  function addFiles(list: FileList | null) {
    if (!list) return;
    setError(null);
    const room = MAX_IMAGES_PER_PRODUCT - photoCount;
    const picked = [...list].filter((f) => f.type.startsWith("image/")).slice(0, Math.max(0, room));
    if (list.length > picked.length) {
      setNotice(`Up to ${MAX_IMAGES_PER_PRODUCT} photos per product, images only.`);
    }
    setQueued((q) => [
      ...q,
      ...picked.map((file) => ({ key: `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`, file, preview: URL.createObjectURL(file) })),
    ]);
    if (fileInput.current) fileInput.current.value = "";
  }

  function unqueue(key: string) {
    setQueued((q) => {
      const hit = q.find((x) => x.key === key);
      if (hit) URL.revokeObjectURL(hit.preview);
      return q.filter((x) => x.key !== key);
    });
  }

  async function removeSaved(image: FormImage) {
    if (!window.confirm("Remove this photo?")) return;
    setImageBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/images/${image.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error);
      setImages((list) => list.filter((i) => i.id !== image.id));
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Could not remove the photo.");
    } finally {
      setImageBusy(false);
    }
  }

  async function makeMain(image: FormImage) {
    setImageBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/images/${image.id}`, { method: "PATCH" });
      if (!res.ok) throw new Error();
      setImages((list) => [image, ...list.filter((i) => i.id !== image.id)]);
    } catch {
      setError("Could not change the main photo.");
    } finally {
      setImageBusy(false);
    }
  }

  async function uploadQueued(productId: string): Promise<number> {
    let failed = 0;
    for (const item of queued) {
      try {
        const blob = await shrinkImage(item.file);
        const body = new FormData();
        body.append("file", blob, "photo");
        const res = await fetch(`/api/admin/products/${productId}/images`, { method: "POST", body });
        if (!res.ok) throw new Error();
        const saved = (await res.json()) as FormImage;
        setImages((list) => [...list, saved]);
        unqueue(item.key);
      } catch {
        failed += 1;
      }
    }
    return failed;
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) return;
    setError(null);
    setNotice(null);
    setSaving(true);

    const payload = {
      name,
      slug,
      category,
      price: hasSizes ? undefined : price,
      sizes: sizes.map((s) => ({ label: s.label, price: s.price })),
      colors,
      blurb,
      details: details.split("\n"),
      featured,
    };

    try {
      const res = await fetch(editing ? `/api/admin/products/${initial.id}` : "/api/admin/products", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as { id?: string; error?: string; errors?: string[] };
      if (!res.ok) {
        setError(data.errors?.join(" ") || data.error || "Could not save the product.");
        return;
      }

      const productId = editing ? (initial.id as string) : data.id;
      if (!productId) {
        setError("The product was saved but we couldn't continue. Please refresh the page.");
        return;
      }

      const failed = queued.length > 0 ? await uploadQueued(productId) : 0;

      if (!editing) {
        // The product now exists: continue on its edit page so nothing is created twice.
        router.push(`/b/admin/products/${productId}${failed ? "?photos=failed" : "?saved=1"}`);
        router.refresh();
        return;
      }

      if (failed > 0) {
        setError(`Saved, but ${failed} photo${failed === 1 ? "" : "s"} couldn't be uploaded. Remove and add ${failed === 1 ? "it" : "them"} again.`);
      } else {
        setNotice("Saved. Your changes are live on the shop.");
      }
      router.refresh();
    } catch {
      setError("Network problem. Please check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="admin-form" onSubmit={onSubmit} noValidate>
      {/* ---------------------------------------------------------- basics */}
      <section className="glass panel form">
        <h2 className="summary-title">Details</h2>

        <label className="field">
          <span>Product name</span>
          <input value={name} onChange={(e) => onNameChange(e.target.value)} required maxLength={LIMITS.name} placeholder="e.g. Faux-Fur Duvet" />
        </label>

        <div className="field-row">
          <label className="field">
            <span>Category</span>
            <select value={category} onChange={(e) => setCategory(e.target.value)} required>
              <option value="" disabled>
                Choose a category
              </option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Web address {editing && "(can't be changed)"}</span>
            <input
              value={slug}
              onChange={(e) => {
                setSlug(e.target.value);
                setSlugTouched(true);
              }}
              readOnly={editing}
              maxLength={LIMITS.slug}
              placeholder="faux-fur-duvet"
              aria-describedby="slug-help"
            />
            <small id="slug-help" className="muted">
              /product/{slug || "…"}
            </small>
          </label>
        </div>

        <label className="field">
          <span>Short description</span>
          <textarea value={blurb} onChange={(e) => setBlurb(e.target.value)} rows={3} required maxLength={LIMITS.blurb} />
        </label>

        <label className="field">
          <span>Highlights (one per line, optional)</span>
          <textarea
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            rows={4}
            placeholder={"Machine washable\nElasticated skirt keeps it in place"}
          />
        </label>

        <label className="check">
          <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
          <span>Show under “Customer favourites” on the home page</span>
        </label>
      </section>

      {/* ----------------------------------------------------- price/sizes */}
      <section className="glass panel form">
        <h2 className="summary-title">Price &amp; sizes</h2>

        {!hasSizes && (
          <label className="field">
            <span>Price (₦)</span>
            <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="numeric" placeholder="e.g. 28000" required />
          </label>
        )}

        {hasSizes && (
          <>
            <p className="muted small">Each size has its own price.{cheapest !== null && <> The shop shows “from ₦{cheapest.toLocaleString("en-US")}”.</>}</p>
            <ul className="rows">
              {sizes.map((s, i) => (
                <li key={i} className="row-pair">
                  <input
                    aria-label={`Size ${i + 1} name`}
                    value={s.label}
                    onChange={(e) => setSizes((list) => list.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
                    placeholder="Size name, e.g. Queen (6 × 6 ft)"
                    maxLength={LIMITS.label}
                  />
                  <input
                    aria-label={`Size ${i + 1} price in naira`}
                    value={s.price}
                    onChange={(e) => setSizes((list) => list.map((x, j) => (j === i ? { ...x, price: e.target.value } : x)))}
                    inputMode="numeric"
                    placeholder="Price ₦"
                  />
                  <button type="button" className="link-btn" onClick={() => setSizes((list) => list.filter((_, j) => j !== i))}>
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}

        <div className="admin-inline">
          <button type="button" className="btn btn-ghost" onClick={() => setSizes((list) => [...list, emptySize()])} disabled={sizes.length >= LIMITS.sizes}>
            + Add a size
          </button>
          {hasSizes && (
            <button type="button" className="link-btn" onClick={() => setSizes([])}>
              No sizes, use a single price
            </button>
          )}
        </div>
      </section>

      {/* -------------------------------------------------------- colours */}
      <section className="glass panel form">
        <h2 className="summary-title">Colours</h2>
        {colors.length === 0 && <p className="muted small">Optional. Add colours if customers can choose one.</p>}
        <ul className="rows">
          {colors.map((c, i) => (
            <li key={i} className="row-pair row-color">
              <input
                type="color"
                aria-label={`Colour ${i + 1} swatch`}
                value={/^#[0-9a-fA-F]{6}$/.test(c.hex) ? c.hex : "#d8c3a5"}
                onChange={(e) => setColors((list) => list.map((x, j) => (j === i ? { ...x, hex: e.target.value } : x)))}
              />
              <input
                aria-label={`Colour ${i + 1} name`}
                value={c.name}
                onChange={(e) => setColors((list) => list.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                placeholder="Colour name, e.g. Ivory"
                maxLength={LIMITS.label}
              />
              <button type="button" className="link-btn" onClick={() => setColors((list) => list.filter((_, j) => j !== i))}>
                Remove
              </button>
            </li>
          ))}
        </ul>
        <div className="admin-inline">
          <button type="button" className="btn btn-ghost" onClick={() => setColors((list) => [...list, emptyColor()])} disabled={colors.length >= LIMITS.colors}>
            + Add a colour
          </button>
        </div>
      </section>

      {/* --------------------------------------------------------- photos */}
      <section className="glass panel form">
        <h2 className="summary-title">Photos</h2>
        <p className="muted small">
          The first photo is the main one. Photos are resized automatically. Up to {MAX_IMAGES_PER_PRODUCT}.
        </p>

        {(images.length > 0 || queued.length > 0) && (
          <ul className="photo-grid">
            {images.map((img, i) => (
              <li key={img.id} className="photo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.url} alt={`Product photo ${i + 1}`} />
                {i === 0 && <b className="photo-main">Main</b>}
                <div className="photo-actions">
                  {i !== 0 && (
                    <button type="button" className="link-btn" disabled={imageBusy} onClick={() => makeMain(img)}>
                      Make main
                    </button>
                  )}
                  <button type="button" className="link-btn" disabled={imageBusy} onClick={() => removeSaved(img)}>
                    Remove
                  </button>
                </div>
              </li>
            ))}
            {queued.map((q) => (
              <li key={q.key} className="photo is-queued">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={q.preview} alt="Photo waiting to upload" />
                <b className="photo-main">Not saved yet</b>
                <div className="photo-actions">
                  <button type="button" className="link-btn" onClick={() => unqueue(q.key)}>
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="admin-inline">
          <input
            ref={fileInput}
            id="photo-input"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            hidden
            onChange={(e) => addFiles(e.target.files)}
          />
          <button type="button" className="btn btn-ghost" onClick={() => fileInput.current?.click()} disabled={photoCount >= MAX_IMAGES_PER_PRODUCT}>
            + Add photos
          </button>
          <span className="muted small">JPEG, PNG or WebP</span>
        </div>
      </section>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {notice && !error && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}

      <div className="admin-savebar glass">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? (queued.length > 0 ? "Saving and uploading photos…" : "Saving…") : editing ? "Save changes" : "Create product"}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => router.push("/b/admin/products")} disabled={saving}>
          Back to products
        </button>
      </div>
    </form>
  );
}
