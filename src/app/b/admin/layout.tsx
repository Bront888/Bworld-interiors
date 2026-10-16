import type { Metadata } from "next";
import "./admin.css";

// Covers the sign-in page and everything behind it.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
