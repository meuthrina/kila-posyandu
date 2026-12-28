/**
 * Halaman Cara Kerja (`/cara-kerja`) terhubung ke `GET /api/public/how-it-works`.
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2B).
 */

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

// Struktur tahapan panduan dari endpoint publik /api/public/how-it-works
interface PublicHowItWorksStep {
  id: string;
  stepOrder: number;
  title: string;
  description: string;
  audience: "PUBLIK" | "KADER" | "PUSKESMAS";
}

// Memetakan enum audiens database ke label ramah pembaca
function formatAudienceLabel(audience: PublicHowItWorksStep["audience"]): string {
  if (audience === "KADER") return "Kader Posyandu";
  if (audience === "PUSKESMAS") return "Mitra Puskesmas & Admin";
  return "Orang Tua / Wali";
}

// Komponen halaman Cara Kerja yang memuat tahapan aktif dari database CMS Admin
export default function CaraKerjaPage() {
  // State daftar tahapan, loading, dan error
  const [steps, setSteps] = useState<PublicHowItWorksStep[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>("");

  // Mengambil tahapan aktif dari GET /api/public/how-it-works
  useEffect(() => {
    let cancelled = false;
    const loadSteps = async () => {
      setIsLoading(true);
      setErrorMsg("");
      try {
        const res = await fetch("/api/public/how-it-works");
        if (!res.ok) throw new Error("Gagal memuat tahapan Cara Kerja.");
        const json = (await res.json()) as { data?: PublicHowItWorksStep[] };
        if (!cancelled) {
          setSteps(json.data ?? []);
        }
      } catch {
        if (!cancelled) {
          setErrorMsg("Gagal memuat panduan Cara Kerja. Silakan coba muat ulang.");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadSteps();
    return () => {
      cancelled = true;
    };
  }, []);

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

      {errorMsg ? (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-[#FCE8EE] text-[#A8244B] text-xs font-semibold"
        >
          {errorMsg}
        </div>
      ) : isLoading ? (
        <div className="neu-surface-sm rounded-3xl p-6 text-xs text-[#6B535E]">
          Memuat tahapan alur kerja KILA...
        </div>
      ) : steps.length === 0 ? (
        <div className="neu-surface-sm rounded-3xl p-6 text-xs text-[#543D48]">
          Belum ada tahapan panduan yang dipublikasikan.
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {steps.map((st) => (
            <div
              key={st.id}
              className="neu-surface rounded-[28px] p-6 sm:p-7 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full bg-[#F2DCE4] text-[#9E2B52] text-xs font-bold">
                    {formatAudienceLabel(st.audience)}
                  </span>
                  <span className="text-2xl font-extrabold text-[#C94A74]/60 tabular-nums">
                    {String(st.stepOrder).padStart(2, "0")}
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
      )}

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
