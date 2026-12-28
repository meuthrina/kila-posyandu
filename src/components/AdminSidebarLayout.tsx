/**
 * Layout sidebar CMS khusus Administrator Puskesmas (`/admin/**`) terhubung ke Better Auth (`useSession` & `signOut`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2D & 3.1),
 *        docs/context/changelog-keputusan.md (ADR-004),
 *        AGENTS.md (Layout CMS tanpa PublicNavbar).
 */

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  BookOpen,
  Building2,
  CheckSquare,
  Heart,
  Layers,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  ShieldAlert,
  X,
} from "lucide-react";
import { signOut, useSession } from "@/lib/auth-client";

// Daftar 6 menu navigasi sidebar CMS Administrator Puskesmas
const ADMIN_MENU_ITEMS = [
  {
    path: "/admin",
    label: "Laporan & Monitoring",
    icon: LayoutDashboard,
  },
  {
    path: "/admin/posyandu",
    label: "Kelola Posyandu",
    icon: Building2,
  },
  {
    path: "/admin/master-stok",
    label: "Master Jenis Stok",
    icon: Layers,
  },
  {
    path: "/admin/literasi",
    label: "Kelola Literasi Artikel",
    icon: BookOpen,
  },
  {
    path: "/admin/cara-kerja",
    label: "Kelola Cara Kerja",
    icon: CheckSquare,
  },
  {
    path: "/admin/standar-who",
    label: "Standar Penilaian WHO",
    icon: Award,
  },
] as const;

// Komponen layout sidebar & RBAC guard untuk seluruh rute `/admin/**`
export default function AdminSidebarLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  // Membaca sesi Better Auth aktif di sisi klien
  const { data: session, isPending } = useSession();

  // State drawer mobile & proses keluar
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const user = session?.user ?? null;
  const role = String(user?.role ?? "").toUpperCase();

  // Mengarahkan pengguna yang belum login ke halaman /login
  useEffect(() => {
    if (!isPending && !user) {
      router.replace("/login");
    }
  }, [isPending, user, router]);

  // Mengakhiri sesi Better Auth di server lalu kembali ke portal publik
  const handleLogout = async () => {
    setSidebarOpen(false);
    setIsLoggingOut(true);
    try {
      await signOut();
      router.push("/");
      router.refresh();
    } finally {
      setIsLoggingOut(false);
    }
  };

  if (isPending) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="neu-surface rounded-[28px] max-w-md w-full p-7 text-center text-xs font-semibold text-[#6B535E]">
          Memverifikasi sesi Administrator Puskesmas...
        </div>
      </div>
    );
  }

  // Belum login (401)
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="neu-surface rounded-[28px] max-w-md w-full p-7 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#F2DCE4] text-[#B53D65] flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
              Autentikasi Diperlukan (401)
            </p>
            <h1 className="kila-heading text-2xl font-extrabold text-[#24151C]">
              Dashboard CMS Administrator Puskesmas
            </h1>
            <p className="text-xs text-[#543D48] leading-relaxed">
              Silakan masuk terlebih dahulu menggunakan akun Administrator
              Puskesmas.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
            <Link
              href="/login"
              className="w-full sm:w-auto neu-btn-primary px-5 py-3 rounded-full text-xs font-bold text-white"
            >
              Masuk sebagai Administrator
            </Link>
            <Link
              href="/"
              className="w-full sm:w-auto neu-btn px-5 py-3 rounded-full text-xs font-bold text-[#543D48]"
            >
              Kembali ke Beranda
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Salah peran (mis. KADER membuka /admin/*) -> 403 Akses Ditolak
  if (role !== "ADMIN") {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="neu-surface rounded-[28px] max-w-md w-full p-7 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#FCE8EE] text-[#A8244B] flex items-center justify-center mx-auto">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#A8244B]">
              Akses Ditolak (403)
            </p>
            <h1 className="kila-heading text-2xl font-extrabold text-[#24151C]">
              Khusus Administrator Puskesmas
            </h1>
            <p className="text-xs text-[#543D48] leading-relaxed">
              Akun Kader hanya memiliki akses pada panel manajemen Posyandu
              penugasan Anda.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
            <Link
              href="/kader/sekali-catat"
              className="w-full sm:w-auto neu-btn-primary px-5 py-3 rounded-full text-xs font-bold text-white"
            >
              Kembali ke Panel Kader
            </Link>
            <Link
              href="/"
              className="w-full sm:w-auto neu-btn px-5 py-3 rounded-full text-xs font-bold text-[#543D48]"
            >
              Beranda
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Merender isi sidebar kiri untuk desktop & mobile drawer
  const renderSidebarContent = () => (
    <div className="flex flex-col h-full justify-between p-5 bg-[#F9F0F3] border-r border-[#E5D2DA]">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/admin"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-2.5 rounded-2xl"
          >
            <div className="w-9 h-9 rounded-2xl neu-btn-primary flex items-center justify-center text-white">
              <Heart className="w-4 h-4 fill-white/90" />
            </div>
            <div>
              <span className="text-base font-extrabold tracking-tight text-[#24151C] block">
                KILA CMS
              </span>
              <span className="text-[10px] font-bold uppercase text-[#B53D65] block">
                Mitra Puskesmas
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden neu-btn p-1.5 rounded-xl"
            aria-label="Tutup sidebar CMS"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="neu-inset rounded-2xl p-3.5 text-xs">
          <p className="font-extrabold text-[#24151C]">{user.name}</p>
          <p className="text-[11px] text-[#6B535E] mt-0.5">
            Supervisi Lintas Posyandu
          </p>
        </div>

        <nav className="space-y-1.5" aria-label="Menu CMS Administrator">
          {ADMIN_MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.path === "/admin"
                ? pathname === "/admin"
                : pathname === item.path ||
                  pathname?.startsWith(`${item.path}/`);
            return (
              <Link
                key={item.path}
                href={item.path}
                onClick={() => setSidebarOpen(false)}
                className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl text-xs font-bold transition-all ${
                  active
                    ? "neu-btn-primary text-white"
                    : "text-[#543D48] hover:text-[#24151C] hover:bg-[#EFE2E7]"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t border-[#E5D2DA] space-y-2">
        <Link
          href="/"
          onClick={() => setSidebarOpen(false)}
          className="w-full neu-btn py-2.5 px-4 rounded-2xl text-xs font-bold text-[#543D48] flex items-center justify-center"
        >
          Lihat Portal Publik
        </Link>
        <button
          type="button"
          disabled={isLoggingOut}
          onClick={handleLogout}
          className="w-full neu-btn py-3 px-4 rounded-2xl text-xs font-bold text-[#A8244B] flex items-center justify-center gap-2 disabled:opacity-60"
        >
          <LogOut className="w-4 h-4" />
          <span>{isLoggingOut ? "Keluar..." : "Keluar ke Portal Publik"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex w-full min-h-screen">
      {/* Desktop Fixed Left Sidebar */}
      <aside className="hidden lg:block w-68 shrink-0 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 h-full shadow-xl">{renderSidebarContent()}</div>
          <div
            className="flex-1 bg-[#24151C]/35"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Main CMS Content Area (TANPA PublicNavbar) */}
      <div className="flex-1 min-w-0 p-4 sm:p-8">
        <div className="max-w-5xl mx-auto space-y-6">
          {/* Mobile Header Trigger */}
          <div className="lg:hidden flex items-center justify-between neu-surface-sm rounded-2xl p-3.5">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="neu-btn p-2 rounded-xl"
              aria-label="Buka menu sidebar CMS"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-xs font-extrabold text-[#B53D65]">
              CMS Administrator Puskesmas
            </span>
            <button
              type="button"
              disabled={isLoggingOut}
              onClick={handleLogout}
              className="text-xs font-bold text-[#A8244B] disabled:opacity-60"
            >
              Keluar
            </button>
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}
