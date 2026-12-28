/**
 * Shell layout global yang memisahkan rute publik/Kader (dengan PublicNavbar)
 * dari rute CMS Administrator (`/admin/*`, menggunakan AdminSidebarLayout).
 * Acuan: AGENTS.md (Peta Navigasi & RBAC).
 */

"use client";

import React from "react";
import { usePathname } from "next/navigation";
import PublicNavbar from "@/components/PublicNavbar";
import PublicFooter from "@/components/PublicFooter";

// Komponen wrapper shell aplikasi untuk memisahkan tampilan publik/Kader vs CMS Admin
export default function AppShell({ children }: { children: React.ReactNode }) {
  // Membaca path rute aktif saat ini
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith("/admin");

  // Rute /admin/* menggunakan AdminSidebarLayout khusus TANPA PublicNavbar & PublicFooter
  if (isAdminRoute) {
    return <div className="kila-neu-root min-h-screen relative">{children}</div>;
  }

  return (
    <div className="kila-neu-root min-h-screen relative overflow-x-hidden">
      {/* Ambient Blush Orbs (lembut, tidak silau) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-32 -left-24 w-96 h-96 rounded-full bg-[#EBC6D4]/30 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-48 -right-24 w-96 h-96 rounded-full bg-[#E8CED9]/30 blur-3xl"
      />

      <PublicNavbar />

      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-12">
        {children}
        <PublicFooter />
      </main>
    </div>
  );
}
