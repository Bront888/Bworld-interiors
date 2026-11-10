"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { nextPaymentCheckDelay } from "@/lib/payment-polling";

/**
 * Shown only while an order is awaiting payment confirmation. Re-runs the order page on the
 * server on a schedule (see payment-polling.ts), so the page switches to "Payment received"
 * or "Payment not completed" by itself. Once the status changes, the server renders the page
 * without this component, which stops the checks.
 */
export default function PaymentStatusRefresher() {
  const router = useRouter();
  const startedAt = useRef<number>(0);
  const [lastChecked, setLastChecked] = useState<string | null>(null);

  useEffect(() => {
    startedAt.current = Date.now();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;

    const check = () => {
      if (cancelled) return;
      // A hidden tab waits; the check runs as soon as the customer comes back to it.
      if (document.visibilityState === "visible") {
        router.refresh();
        setLastChecked(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
      }
      schedule();
    };
    const schedule = () => {
      timer = setTimeout(check, nextPaymentCheckDelay(Date.now() - startedAt.current));
    };
    const onVisible = () => {
      if (document.visibilityState !== "visible" || cancelled) return;
      clearTimeout(timer);
      check();
    };

    schedule();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [router]);

  return (
    <p className="muted small" role="status" aria-live="polite">
      This page checks your payment automatically — no need to reload.
      {lastChecked && <> Last checked at {lastChecked}.</>}
    </p>
  );
}
