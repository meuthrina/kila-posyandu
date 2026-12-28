/**
 * Halaman fallback 404 (Not Found) bergaya Soft Blush Neumorphism untuk KILA Posyandu.
 * Acuan: AGENTS.md (Design System Soft Blush Neumorphism & WCAG 2.1 AA).
 */

import Link from "next/link";
import { Compass } from "lucide-react";

// Komponen halaman 404 ketika rute tidak ditemukan
export default function NotFoundPage() {
  return (
    <div className="max-w-lg mx-auto py-12">
      <div className="neu-surface rounded-[28px] p-8 text-center space-y-5">
        <div className="w-12 h-12 rounded-2xl bg-[#F2DCE4] text-[#B53D65] flex items-center justify-center mx-auto">
          <Compass className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65] tabular-nums">
            Kesalahan 404
          </p>
          <h1 className="kila-display text-3xl font-extrabold text-[#24151C]">
            Halaman Tidak Ditemukan
          </h1>
          <p className="text-xs sm:text-sm text-[#543D48] leading-relaxed">
            Tautan yang Anda buka mungkin sudah dipindahkan atau tidak tersedia.
            Silakan kembali ke Beranda atau cek layanan Posyandu melalui menu
            utama.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <Link
            href="/"
            className="neu-btn-primary px-6 py-3 rounded-full text-xs font-bold text-white"
          >
            Kembali ke Beranda
          </Link>
          <Link
            href="/jadwal"
            className="neu-btn px-5 py-3 rounded-full text-xs font-bold text-[#24151C]"
          >
            Lihat Jadwal Posyandu
          </Link>
        </div>
      </div>
    </div>
  );
}
