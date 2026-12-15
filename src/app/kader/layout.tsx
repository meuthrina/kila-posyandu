"use client";

import React from "react";
import Link from "next/link";
import { Lock } from "lucide-react";
import { useKila } from "@/context/KilaContext";

export default function KaderRoutesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { currentUser } = useKila();

  if (currentUser?.role !== "kader") {
    return (
      <div className="max-w-md mx-auto py-10">
        <div className="neu-surface rounded-[28px] p-7 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#F2DCE4] text-[#B53D65] flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
              Ruang Kerja Khusus Kader
            </p>
            <h1 className="kila-heading text-2xl font-extrabold text-[#24151C]">
              Masuk sebagai Kader Posyandu
            </h1>
            <p className="text-xs text-[#543D48] leading-relaxed">
              Halaman manajemen Sekali Catat, Stok Imunisasi, Jadwal, dan Rekap
              Bulanan hanya dapat diakses oleh Kader Posyandu terdaftar.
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

  return <>{children}</>;
}
