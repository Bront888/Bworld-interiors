"use client";

import { useState } from "react";
import type { FulfillmentStatus, OrderStatus } from "@prisma/client";

const nextByStatus: Partial<Record<FulfillmentStatus, FulfillmentStatus[]>> = {
  UNFULFILLED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["FULFILLED"],
};

export default function FulfillmentControl({ reference, payment, current }: { reference: string; payment: OrderStatus; current: FulfillmentStatus }) {
  const [status, setStatus] = useState(current);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const options = (nextByStatus[status] ?? []).filter((next) => next !== "CANCELLED" || payment === "FAILED");
  async function update(next: FulfillmentStatus) {
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/admin/orders/${encodeURIComponent(reference)}/fulfillment`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: next }),
      });
      const result = await response.json();
      if (!response.ok) { setError(result.error ?? "Could not update this order."); return; }
      setStatus(result.status as FulfillmentStatus);
      window.location.reload();
    } catch { setError("Could not update this order. Check your connection and try again."); }
    finally { setBusy(false); }
  }
  if (!options.length) return <p className="muted small">This fulfilment status is closed. Any payment adjustment must be handled through payment support.</p>;
  return <div className="admin-order-controls"><p className="muted small">Manual actions change fulfilment only. They cannot change or confirm payment.</p><div className="admin-actions">{options.map((next) => <button key={next} type="button" className={`btn ${next === "CANCELLED" ? "btn-ghost" : "btn-primary"}`} disabled={busy} onClick={() => update(next)}>{busy ? "Saving…" : `Mark ${next.toLowerCase()}`}</button>)}</div>{error && <p className="error" role="alert">{error}</p>}</div>;
}
