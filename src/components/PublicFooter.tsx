"use client";

import Link from "next/link";

export default function PublicFooter() {
  return (
    <footer className="mt-16 pt-8 pb-10 border-t border-[#E6D4DC]">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <p className="text-sm font-extrabold text-[#24151C]">
            KILA • Kesehatan &amp; Informasi Layanan Ibu &amp; Anak
          </p>
          <p className="text-xs text-[#6B535E] max-w-xl leading-relaxed">
            Platform digitalisasi Posyandu Kota Cilegon. Mengutamakan pelindungan
            data pribadi (UU No. 27/2022) dan standar antropometri WHO (Permenkes
            No. 2/2020).
          </p>
        </div>
        <div className="flex flex-wrap gap-4 text-xs font-bold text-[#6B535E]">
          <Link href="/tentang" className="hover:text-[#B53D65] transition-colors">
            Tentang
          </Link>
          <Link
            href="/cara-kerja"
            className="hover:text-[#B53D65] transition-colors"
          >
            Cara Kerja
          </Link>
          <Link href="/cek-kms" className="hover:text-[#B53D65] transition-colors">
            Cek KMS
          </Link>
          <Link href="/mitra" className="hover:text-[#B53D65] transition-colors">
            Mitra CSR
          </Link>
        </div>
      </div>
    </footer>
  );
}
