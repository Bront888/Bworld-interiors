"use client";

import { useEffect } from "react";
import { recordInterest } from "@/lib/interests";

/** Remembers, on this device only, that the customer looked at this product. Renders nothing. */
export default function InterestTracker({ slug, category }: { slug: string; category: string }) {
  useEffect(() => {
    recordInterest(slug, category, "view");
  }, [slug, category]);
  return null;
}
