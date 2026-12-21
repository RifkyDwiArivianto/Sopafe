import type { Metadata, Viewport } from "next";
import "@fontsource-variable/instrument-sans";
import "@fontsource-variable/newsreader";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Sopafe", template: "%s · Sopafe" },
  description: "Sopafe: editor SOP visual. Susun SOP langkah demi langkah, dapatkan flowchart swimlane dan dokumen SOP berformat baku siap cetak atau PDF, lengkap dengan persetujuan bertingkat.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
