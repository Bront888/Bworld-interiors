import type { Metadata, Viewport } from "next";
import { DM_Sans, DM_Serif_Display } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/components/CartProvider";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SiteChrome from "@/components/SiteChrome";

const display = DM_Serif_Display({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-display", display: "swap" });
const body = DM_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  icons: { icon: "/brand/Standalone-icon-BlueBG.svg" },
  title: { default: "Bworld Interiors: Bedding, Curtains, Bath & Décor", template: "%s · Bworld Interiors" },
  description:
    "Shop duvets, bedsheets, curtains, towels, bathing robes, pillows, bed toppers and home décor from Bworld Interiors. Pay securely online or order on WhatsApp.",
};

export const viewport: Viewport = {
  themeColor: "#192642",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <div className="backdrop" aria-hidden="true">
          <span className="shape shape-1" />
          <span className="shape shape-2" />
          <span className="shape shape-3" />
          <span className="shape shape-4" />
          <span className="shape shape-5" />
          <span className="shape shape-6" />
        </div>
        <CartProvider>
          <SiteChrome header={<Header />} footer={<Footer />}>
            {children}
          </SiteChrome>
        </CartProvider>
      </body>
    </html>
  );
}
