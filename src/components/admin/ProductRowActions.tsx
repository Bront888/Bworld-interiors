"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Props = { id: string; name: string; status: "ACTIVE" | "ARCHIVED"; redirectTo?: string };

export default function ProductRowActions({ id, name, status, redirectTo }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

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
    if (next === "ARCHIVED" && !window.confirm(`Archive “${name}”? It will be hidden from the shop but kept for your records.`)) {
      return;
    }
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
        <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => setStatus("ARCHIVED")}>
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
    </div>
  );
}
