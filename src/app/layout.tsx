/**
 * Root Layout Next.js App Router (`src/app/layout.tsx`) dengan font Inter dan AppShell.
 * Acuan: AGENTS.md (Design System Soft Blush Neumorphism & WCAG 2.1 AA) & Next.js 16.5.1 cacheComponents.
 */

import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Suspense } from "react";
import AppShell from "@/components/AppShell";
import "./globals.css";

// Konfigurasi Google Font Inter dengan CSS variable untuk tipografi modified Inter
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

// Metadata SEO & deskripsi aplikasi KILA Posyandu
export const metadata: Metadata = {
  title: "KILA • Kesehatan & Informasi Layanan Ibu & Anak Kota Cilegon",
  description:
    "Platform digitalisasi Posyandu dengan pencatatan Sekali Catat, transparansi stok vaksin, dan KMS Digital berstandar WHO (Permenkes No. 2/2020) & UU PDP No. 27/2022.",
};

// Komponen RootLayout utama aplikasi
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${inter.variable} ${inter.className} h-full antialiased`}
    >
      <body className="kila-neu-root min-h-full flex flex-col">
        <Suspense fallback={<div className="min-h-screen bg-[#F6ECEF]" />}>
          <AppShell>{children}</AppShell>
        </Suspense>
      </body>
    </html>
  );
}
