/**
 * Halaman Dampak Sosial & Mitra CSR (`/mitra`) terhubung ke `GET /api/public/impact-summary`.
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2B) & docs/context/audit-etika-AI.md (UU PDP — agregat anonim saja).
 */

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";

// Struktur respons agregat anonim dari GET /api/public/impact-summary
interface ImpactSummaryData {
  activePosyanduCount: number;
  totalChildrenCount: number;
  totalVisitsCount: number;
  riskStuntingVisitsCount: number;
  riskStuntingPct: number;
  activeReferralsCount: number;
  posyanduBreakdown: Array<{
    id: string;
    name: string;
    kelurahan: string;
    city: string;
    childrenCount: number;
    visitsCount: number;
    referralsCount: number;
  }>;
  privacyNotice: string;
}

// Skema kolaborasi kemitraan B2G & CSR sesuai proposal KILA
const PARTNERSHIP_SCHEMES = [
  {
    id: "partner-b2g",
    title: "1. Mitra Puskesmas & Pemerintah Daerah (B2G)",
    description:
      "Supervisi rekap otomatis seluruh Posyandu kelurahan, peringatan dini indikasi skrining risiko (< -2 SD), dan standar rujukan klinis.",
  },
  {
    id: "partner-csr",
    title: "2. Program CSR Industri",
    description:
      "Penyaluran tepat sasaran PMT pangan lokal protein hewani dan alat antropometri digital berbasis data agregat wilayah yang terukur.",
  },
] as const;

// Komponen halaman Mitra CSR dengan statistik agregat anonim langsung dari database
export default function MitraDampakPage() {
  // State data dampak agregat, loading, dan error
  const [summary, setSummary] = useState<ImpactSummaryData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>("");

  // Memuat statistik agregat anonim dari GET /api/public/impact-summary
  useEffect(() => {
    let cancelled = false;
    const loadImpact = async () => {
      setIsLoading(true);
      setErrorMsg("");
      try {
        const res = await fetch("/api/public/impact-summary");
        if (!res.ok) throw new Error("Gagal memuat ringkasan dampak sosial.");
        const json = (await res.json()) as { data?: ImpactSummaryData };
        if (!cancelled) {
          setSummary(json.data ?? null);
        }
      } catch {
        if (!cancelled) {
          setErrorMsg("Gagal memuat data dampak sosial. Silakan coba muat ulang.");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadImpact();
    return () => {
      cancelled = true;
    };
  }, []);

  // Nilai kunjungan maksimum antar-Posyandu untuk skala proporsional bar chart agregat
  const maxVisits = Math.max(
    1,
    ...(summary?.posyanduBreakdown.map((p) => p.visitsCount) ?? [1])
  );

  return (
    <div className="space-y-8">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
            Transparansi Agregat Regional • Tanpa Data Pribadi Anak
          </p>
          <h1 className="kila-display text-3xl sm:text-5xl font-extrabold text-[#24151C]">
            Dampak Sosial &amp; Mitra CSR
          </h1>
          <p className="text-sm sm:text-base text-[#543D48] max-w-2xl">
            Ringkasan indikator kesehatan ibu &amp; anak secara agregat untuk
            kolaborasi Puskesmas, Pemerintah Daerah, dan Mitra CSR Industri.
          </p>
        </div>
        <Link
          href="/login"
          className="neu-btn-primary px-5 py-3 rounded-full text-xs font-bold text-white self-start md:self-auto"
        >
          Masuk Portal Mitra Puskesmas →
        </Link>
      </section>

      {/* Privacy Notice */}
      <div className="neu-surface-sm rounded-3xl p-4 flex items-start gap-3 text-xs text-[#543D48]">
        <ShieldCheck className="w-5 h-5 text-[#B53D65] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-[#24151C]">
            Perlindungan Data Agregat (UU PDP):
          </strong>{" "}
          {summary?.privacyNotice ??
            "Statistik ini bersifat agregat dan anonim tanpa menampilkan nama, nomor telepon, atau identitas individu balita (UU No. 27/2022)."}
        </p>
      </div>

      {errorMsg ? (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-[#FCE8EE] text-[#A8244B] text-xs font-semibold"
        >
          {errorMsg}
        </div>
      ) : isLoading || !summary ? (
        <div className="neu-surface-sm rounded-3xl p-6 text-xs text-[#6B535E]">
          Memuat statistik agregat lintas Posyandu...
        </div>
      ) : (
        <>
          {/* 4 Agregat KPI */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="neu-surface-sm rounded-3xl p-5">
              <p className="text-xs font-bold text-[#6B535E]">
                Posyandu Terhubung
              </p>
              <p className="text-3xl font-extrabold text-[#24151C] mt-1 tabular-nums">
                {summary.activePosyanduCount}
              </p>
              <p className="text-[11px] text-[#B53D65] font-semibold mt-1">
                Unit Posyandu Aktif
              </p>
            </div>

            <div className="neu-surface-sm rounded-3xl p-5">
              <p className="text-xs font-bold text-[#6B535E]">
                Balita Terpantau
              </p>
              <p className="text-3xl font-extrabold text-[#146E4B] mt-1 tabular-nums">
                {summary.totalChildrenCount}
              </p>
              <p className="text-[11px] text-[#6B535E] mt-1 tabular-nums">
                {summary.totalVisitsCount} kunjungan tercatat
              </p>
            </div>

            <div className="neu-surface-sm rounded-3xl p-5">
              <p className="text-xs font-bold text-[#6B535E]">
                Indikasi TB/U &lt; −2 SD
              </p>
              <p className="text-3xl font-extrabold text-[#B53D65] mt-1 tabular-nums">
                {summary.riskStuntingPct}%
              </p>
              <p className="text-[11px] text-[#6B535E] mt-1 tabular-nums">
                {summary.riskStuntingVisitsCount} dari {summary.totalVisitsCount}{" "}
                kunjungan
              </p>
            </div>

            <div className="neu-surface-sm rounded-3xl p-5">
              <p className="text-xs font-bold text-[#6B535E]">
                Tindak Lanjut Rujukan
              </p>
              <p className="text-3xl font-extrabold text-[#24151C] mt-1 tabular-nums">
                {summary.activeReferralsCount}
              </p>
              <p className="text-[11px] text-[#146E4B] font-semibold mt-1">
                Rujukan tercatat Puskesmas
              </p>
            </div>
          </section>

          {/* Sebaran Aktivitas per Posyandu & Skema Kemitraan */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 neu-surface rounded-[28px] p-6 space-y-4">
              <h2 className="kila-heading text-lg font-extrabold text-[#24151C]">
                Sebaran Kunjungan Agregat per Posyandu
              </h2>
              <p className="text-xs text-[#543D48]">
                Data agregat kunjungan penimbangan aktif per unit Posyandu
                (tanpa identitas individu).
              </p>
              <div className="space-y-3.5 pt-2">
                {summary.posyanduBreakdown.map((pos) => {
                  const pctWidth = Math.max(
                    8,
                    Math.round((pos.visitsCount / maxVisits) * 100)
                  );
                  return (
                    <div key={pos.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#24151C]">
                          {pos.name}
                        </span>
                        <span className="text-[#543D48] font-semibold tabular-nums">
                          {pos.childrenCount} balita • {pos.visitsCount} kunjungan
                        </span>
                      </div>
                      <div className="w-full h-3.5 rounded-full neu-inset p-0.5 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#DF7A9B] to-[#B53D65]"
                          style={{ width: `${pctWidth}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="text-[11px] text-[#6B535E] pt-2">
                Catatan: Data simulasi pengembangan untuk evaluasi program,
                bukan statistik resmi pemerintah/WHO.
              </p>
            </div>

            <div className="lg:col-span-6 neu-surface rounded-[28px] p-6 space-y-4">
              <h2 className="kila-heading text-lg font-extrabold text-[#24151C]">
                Skema Kolaborasi &amp; Kemitraan
              </h2>
              <div className="space-y-3">
                {PARTNERSHIP_SCHEMES.map((scheme) => (
                  <div key={scheme.id} className="neu-inset rounded-2xl p-4">
                    <p className="text-xs font-extrabold text-[#B53D65]">
                      {scheme.title}
                    </p>
                    <p className="text-xs text-[#543D48] mt-1 leading-relaxed">
                      {scheme.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
