import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sistem Penjualan — Toko Berkah Jaya",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-slate-100 text-slate-800">{children}</body>
    </html>
  );
}
