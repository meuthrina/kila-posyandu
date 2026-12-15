import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Suspense } from "react";
import { KilaProvider } from "@/context/KilaContext";
import AppShell from "@/components/AppShell";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "KILA • Kesehatan & Informasi Layanan Ibu & Anak Kota Cilegon",
  description:
    "Platform digitalisasi Posyandu Kota Cilegon dengan pencatatan Sekali Catat, transparansi stok vaksin, dan KMS Digital berstandar WHO (Permenkes No. 2/2020) & UU PDP No. 27/2022.",
};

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
        <KilaProvider>
          <Suspense fallback={<div className="min-h-screen bg-[#F6ECEF]" />}>
            <AppShell>{children}</AppShell>
          </Suspense>
        </KilaProvider>
      </body>
    </html>
  );
}
