"use client";

import Link from "next/link";
import { useKila } from "@/context/KilaContext";

export default function CaraKerjaPage() {
  const { howItWorks } = useKila();

  return (
    <div className="space-y-8">
      <section className="max-w-2xl space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
          Alur Sistem Terintegrasi
        </p>
        <h1 className="kila-display text-3xl sm:text-5xl font-extrabold text-[#24151C]">
          Cara Kerja KILA
        </h1>
        <p className="text-sm sm:text-base text-[#543D48]">
          Tiga peran saling terhubung dalam satu ekosistem data yang aman dan
          minim beban administrasi.
        </p>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {howItWorks.map((st) => (
          <div
            key={st.id}
            className="neu-surface rounded-[28px] p-6 sm:p-7 flex flex-col justify-between gap-5"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-full bg-[#F2DCE4] text-[#9E2B52] text-xs font-bold">
                  {st.roleTag}
                </span>
                <span className="text-2xl font-extrabold text-[#C94A74]/60 tabular-nums">
                  {st.stepNumber}
                </span>
              </div>
              <h2 className="kila-heading text-xl font-extrabold text-[#24151C]">
                {st.title}
              </h2>
              <p className="text-xs sm:text-sm text-[#543D48] leading-relaxed">
                {st.description}
              </p>
            </div>
          </div>
        ))}
      </section>

      <div className="neu-surface-sm rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm font-bold text-[#24151C]">
          Siap mengecek grafik pertumbuhan anak Anda sekarang?
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/jadwal"
            className="neu-btn px-5 py-3 rounded-full text-xs font-bold text-[#24151C]"
          >
            Cek Jadwal Posyandu
          </Link>
          <Link
            href="/cek-kms"
            className="neu-btn-primary px-5 py-3 rounded-full text-xs font-bold text-white"
          >
            Masuk ke Cek KMS →
          </Link>
        </div>
      </div>
    </div>
  );
}
