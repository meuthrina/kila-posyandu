"use client";

import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { useKila } from "@/context/KilaContext";

export default function TentangPage() {
  const { posyanduList, whoStandards } = useKila();

  return (
    <div className="space-y-8">
      <section className="max-w-3xl space-y-3">
        <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
          Tentang Aplikasi KILA
        </p>
        <h1 className="kila-display text-3xl sm:text-5xl font-extrabold text-[#24151C]">
          Menghapus kerja ganda kader, mendekatkan data kesehatan ke keluarga.
        </h1>
        <p className="text-base text-[#543D48] leading-relaxed">
          <strong>KILA (Kesehatan &amp; Informasi Layanan Ibu &amp; Anak)</strong>{" "}
          lahir dari kajian lapangan dan simulasi bersama kader Posyandu di Kota
          Cilegon untuk mengatasi pencatatan manual berulang sekaligus menjaga
          privasi data sensitif anak.
        </p>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="neu-surface-sm rounded-3xl p-6 space-y-2">
          <p className="text-2xl font-extrabold text-[#B53D65] tabular-nums">
            {posyanduList.length} Posyandu
          </p>
          <p className="text-sm font-bold text-[#24151C]">
            Jangkauan Multi-Wilayah
          </p>
          <p className="text-xs text-[#543D48] leading-relaxed">
            Mendukung pengelolaan terpisah per RW sekaligus agregasi otomatis
            untuk supervisi Puskesmas Kota Cilegon.
          </p>
        </div>

        <div className="neu-surface-sm rounded-3xl p-6 space-y-2">
          <p className="text-2xl font-extrabold text-[#B53D65]">
            UU PDP No. 27/2022
          </p>
          <p className="text-sm font-bold text-[#24151C]">Privacy by Design</p>
          <p className="text-xs text-[#543D48] leading-relaxed">
            Identitas anak disamarkan, tanpa menampilkan daftar nama balita
            secara terbuka di portal publik, serta verifikasi OTP mandiri untuk
            orang tua tanpa NIK terbuka.
          </p>
        </div>

        <div className="neu-surface-sm rounded-3xl p-6 space-y-2">
          <p className="text-2xl font-extrabold text-[#B53D65]">WCAG 2.1 AA</p>
          <p className="text-sm font-bold text-[#24151C]">
            Inklusif &amp; Offline-Ready
          </p>
          <p className="text-xs text-[#543D48] leading-relaxed">
            Antarmuka ringan dengan tombol stepper besar yang ramah kader senior
            dan penyimpanan draf lokal saat koneksi internet balai Posyandu
            tidak stabil.
          </p>
        </div>
      </section>

      {/* Kepatuhan Medis & Disclaimer Skrining WHO */}
      <section className="neu-surface-sm rounded-3xl p-6 space-y-3">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#B53D65] shrink-0 mt-0.5" />
          <div className="space-y-1.5">
            <h2 className="kila-heading text-base font-extrabold text-[#24151C]">
              Acuan Standar Antropometri &amp; Disclaimer Medis
            </h2>
            <p className="text-xs font-semibold text-[#B53D65]">
              Rujukan: {whoStandards.referenceDoc}
            </p>
            <p className="text-xs text-[#543D48] leading-relaxed">
              {whoStandards.clinicalDisclaimer}
            </p>
          </div>
        </div>
      </section>

      <section className="neu-surface rounded-[28px] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
            Inisiatif Akademik &amp; Pengabdian
          </p>
          <h2 className="kila-heading text-xl font-extrabold text-[#24151C]">
            Program Studi Ilmu Komputer • Universitas Pertamina
          </h2>
          <p className="text-xs text-[#543D48] max-w-xl leading-relaxed">
            Dikembangkan dengan mengacu pada ACM Code of Ethics 2018 dan SE
            Menkominfo No. 9 Tahun 2023 tentang Etika Kecerdasan Artifisial:
            setiap hasil kalkulasi WHO bersifat pendukung keputusan klinis,
            bukan pengganti tenaga kesehatan.
          </p>
        </div>
        <Link
          href="/cara-kerja"
          className="neu-btn-primary px-5 py-3 rounded-full text-xs font-bold text-white shrink-0"
        >
          Pelajari Cara Kerja →
        </Link>
      </section>
    </div>
  );
}
