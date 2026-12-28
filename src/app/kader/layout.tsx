/**
 * Layout guard RBAC khusus rute `/kader/**` terhubung ke sesi Better Auth (`useSession`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2C & 3.1),
 *        docs/context/changelog-keputusan.md (ADR-004).
 */

"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, ShieldAlert } from "lucide-react";
import { useSession } from "@/lib/auth-client";

// Guard navigasi client-side untuk seluruh halaman panel Kader (`/kader/**`)
export default function KaderRoutesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  // Membaca sesi Better Auth aktif di sisi klien
  const { data: session, isPending } = useSession();

  // Normalisasi peran dan posyanduId pengguna aktif
  const user = session?.user ?? null;
  const role = String(user?.role ?? "").toUpperCase();
  const posyanduId =
    typeof user?.posyanduId === "string" && user.posyanduId.trim().length > 0
      ? user.posyanduId
      : null;

  // Mengarahkan pengguna yang belum login ke halaman /login
  useEffect(() => {
    if (!isPending && !user) {
      router.replace("/login");
    }
  }, [isPending, user, router]);

  if (isPending) {
    return (
      <div className="max-w-md mx-auto py-10">
        <div className="neu-surface rounded-[28px] p-7 text-center text-xs font-semibold text-[#6B535E]">
          Memverifikasi sesi Kader Posyandu...
        </div>
      </div>
    );
  }

  // Belum login: tampilkan fallback sementara saat redirect ke /login
  if (!user) {
    return (
      <div className="max-w-md mx-auto py-10">
        <div className="neu-surface rounded-[28px] p-7 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#F2DCE4] text-[#B53D65] flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
              Autentikasi Diperlukan (401)
            </p>
            <h1 className="kila-heading text-2xl font-extrabold text-[#24151C]">
              Masuk sebagai Kader Posyandu
            </h1>
            <p className="text-xs text-[#543D48] leading-relaxed">
              Silakan masuk terlebih dahulu untuk mengakses panel Sekali Catat,
              Stok, Jadwal, dan Rekap Bulanan.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
            <Link
              href="/login"
              className="w-full sm:w-auto neu-btn-primary px-5 py-3 rounded-full text-xs font-bold text-white"
            >
              Masuk Akun Kader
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

  // Salah peran (mis. ADMIN membuka /kader/*) atau KADER belum terikat posyanduId -> 403
  if (role !== "KADER" || !posyanduId) {
    return (
      <div className="max-w-md mx-auto py-10">
        <div className="neu-surface rounded-[28px] p-7 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#FCE8EE] text-[#A8244B] flex items-center justify-center mx-auto">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#A8244B]">
              Akses Ditolak (403)
            </p>
            <h1 className="kila-heading text-2xl font-extrabold text-[#24151C]">
              Halaman Khusus Kader Posyandu
            </h1>
            <p className="text-xs text-[#543D48] leading-relaxed">
              {role === "ADMIN"
                ? "Akun Administrator Puskesmas menggunakan Dashboard CMS untuk supervisi lintas Posyandu."
                : "Akun Kader Anda belum terhubung ke unit Posyandu. Hubungi Administrator Puskesmas."}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
            {role === "ADMIN" ? (
              <Link
                href="/admin"
                className="w-full sm:w-auto neu-btn-primary px-5 py-3 rounded-full text-xs font-bold text-white"
              >
                Buka Dashboard CMS Admin
              </Link>
            ) : (
              <Link
                href="/"
                className="w-full sm:w-auto neu-btn-primary px-5 py-3 rounded-full text-xs font-bold text-white"
              >
                Kembali ke Beranda
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
