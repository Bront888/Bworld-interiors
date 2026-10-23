"use client";

import { usePathname } from "next/navigation";

/**
 * Shows the storefront header/footer around public pages, but not around the
 * admin area, which has its own navigation.
 */
export default function SiteChrome({
  header,
  footer,
  children,
}: {
  header: React.ReactNode;
  footer: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isAdmin = pathname === "/b/admin" || pathname.startsWith("/b/admin/");

  if (isAdmin) return <>{children}</>;

  return (
    <>
      {header}
      <main className="container">{children}</main>
      {footer}
    </>
  );
}
