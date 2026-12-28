/**
 * Error boundary tingkat aplikasi (`src/app/error.tsx`) bergaya Soft Blush Neumorphism
 * tanpa mengekspos stack trace atau informasi sensitif ke pengguna.
 * Acuan: AGENTS.md (Design System) & docs/context/audit-etika-AI.md (R2 OWASP).
 */

"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw } from "lucide-react";

// Komponen fallback error global dengan tombol coba lagi
export default function GlobalErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  // Mencatat digest error ringan hanya untuk debugging konsol (tanpa data sensitif)
  useEffect(() => {
    if (error?.digest) {
      console.error("KILA UI Error Digest:", error.digest);
    }
  }, [error]);

  return (
    <div className="max-w-lg mx-auto py-12">
      <div className="neu-surface rounded-[28px] p-8 text-center space-y-5">
        <div className="w-12 h-12 rounded-2xl bg-[#FCE8EE] text-[#A8244B] flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#A8244B]">
            Terjadi Kendala Sementara
          </p>
          <h1 className="kila-display text-3xl font-extrabold text-[#24151C]">
            Layanan Sedang Memulihkan Diri
          </h1>
          <p className="text-xs sm:text-sm text-[#543D48] leading-relaxed">
            Mohon maaf, terjadi gangguan saat memuat halaman ini. Anda dapat
            mencoba memuat ulang atau kembali ke Beranda.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={reset}
            className="neu-btn-primary px-6 py-3 rounded-full text-xs font-bold text-white inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Coba Lagi</span>
          </button>
          <Link
            href="/"
            className="neu-btn px-5 py-3 rounded-full text-xs font-bold text-[#24151C]"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
