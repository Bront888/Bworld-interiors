"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Props = { id: string; name: string; status: "ACTIVE" | "ARCHIVED"; redirectTo?: string };

export default function ProductRowActions({ id, name, status, redirectTo }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [confirmArchive, setConfirmArchive] = useState(false);

  async function call(url: string, init: RequestInit): Promise<boolean> {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch(url, init);
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setMessage(data.error ?? "Something went wrong. Please try again.");
        return false;
      }
      return true;
    } catch {
      setMessage("Network problem. Please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function setStatus(next: "ACTIVE" | "ARCHIVED") {
    const ok = await call(`/api/admin/products/${id}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    if (ok) router.refresh();
  }

  async function remove() {
    if (
      !window.confirm(
        `Permanently delete “${name}”, including its photos?\n\nThis can't be undone. (Products that were ever ordered can only be archived.)`,
      )
    ) {
      return;
    }
    const ok = await call(`/api/admin/products/${id}`, { method: "DELETE" });
    if (ok) {
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    }
  }

  return (
    <div className="admin-actions">
      <Link href={`/b/admin/products/${id}`} className="btn btn-ghost">
        Edit
      </Link>
      {status === "ACTIVE" ? (
        <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => setConfirmArchive(true)}>
          Archive
        </button>
      ) : (
        <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => setStatus("ACTIVE")}>
          Restore
        </button>
      )}
      <button type="button" className="btn btn-danger" disabled={busy} onClick={remove}>
        Delete
      </button>
      {message && (
        <p className="error admin-actions-msg" role="alert">
          {message}
        </p>
      )}
      {confirmArchive && (
        <div className="admin-confirm-backdrop">
          <section
            className="glass panel admin-confirm"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="archive-confirm-title"
            aria-describedby="archive-confirm-description"
            onKeyDown={(event) => {
              if (event.key === "Escape") setConfirmArchive(false);
            }}
          >
            <h2 id="archive-confirm-title" className="summary-title">Archive this product?</h2>
            <p id="archive-confirm-description" className="muted">
              Archive “{name}”? It will be hidden from the shop, but kept for your records.
            </p>
            <div className="admin-inline admin-confirm-actions">
              <button type="button" className="btn btn-ghost" autoFocus onClick={() => setConfirmArchive(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={busy}
                onClick={() => {
                  setConfirmArchive(false);
                  void setStatus("ARCHIVED");
                }}
              >
                Archive product
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
