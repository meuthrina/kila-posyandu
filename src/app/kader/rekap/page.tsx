/**
 * Halaman Rekap Bulanan Kader (`/kader/rekap`) terhubung ke `GET /api/kader/reports`
 * dan ekspor CSV tersanitasi `GET /api/kader/reports/export`.
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2C & 3.4) & docs/context/audit-etika-AI.md (UU PDP & OWASP CSV).
 */

"use client";

import { useCallback, useEffect, useState } from "react";
import { Download } from "lucide-react";
import { formatIdNumber, formatZScore } from "@/lib/whoCalculator";

// Struktur satu baris register anonim dari GET /api/kader/reports
interface KaderReportRow {
  id: string;
  visitDate: string;
  ageMonths: number;
  weightKg: number;
  heightCm: number;
  zBbu: number;
  zTbu: number;
  statusBbu: string;
  statusTbu: string;
  givenItems: string[];
  child: {
    kmsCode: string;
    maskedName: string;
    gender: "L" | "P";
  };
}

// Struktur respons ringkasan & register bulanan Kader
interface KaderReportData {
  summary: {
    totalVisits: number;
    riskTbuCount: number;
    riskBbuCount: number;
  };
  register: KaderReportRow[];
}

// Komponen halaman Rekap Bulanan & Ekspor CSV Register Anonim Kader
export default function KaderRekapPage() {
  // Filter bulan opsional (kosong = semua periode)
  const [monthFilter, setMonthFilter] = useState<string>("");
  const [report, setReport] = useState<KaderReportData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>("");

  // Memuat rekap bulanan dari GET /api/kader/reports
  const loadReport = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg("");
    try {
      const qs = monthFilter ? `?month=${encodeURIComponent(monthFilter)}` : "";
      const res = await fetch(`/api/kader/reports${qs}`);
      if (!res.ok) throw new Error("Gagal memuat laporan.");
      const json = (await res.json()) as { data?: KaderReportData };
      setReport(json.data ?? null);
    } catch {
      setErrorMsg("Gagal memuat rekap bulanan Posyandu.");
    } finally {
      setIsLoading(false);
    }
  }, [monthFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadReport();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadReport]);

  // URL unduh CSV tersanitasi anti formula-injection
  const exportUrl = monthFilter
    ? `/api/kader/reports/export?month=${encodeURIComponent(monthFilter)}`
    : "/api/kader/reports/export";

  return (
    <div className="space-y-6">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
            Register Anonim (UU PDP) • Panel Kader
          </p>
          <h1 className="kila-display text-3xl sm:text-4xl font-extrabold text-[#24151C] mt-1">
            Rekap Bulanan Posyandu
          </h1>
          <p className="text-xs sm:text-sm text-[#543D48] mt-1">
            Register otomatis tanpa salin ulang, siap diekspor ke format CSV
            Puskesmas yang tersanitasi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="month"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            aria-label="Filter bulan laporan"
            className="neu-inset rounded-2xl px-4 py-2.5 text-xs font-bold outline-none"
          />
          {monthFilter && (
            <button
              type="button"
              onClick={() => setMonthFilter("")}
              className="neu-btn px-3 py-2.5 rounded-2xl text-xs font-bold text-[#543D48]"
            >
              Semua Bulan
            </button>
          )}
          <a
            href={exportUrl}
            className="neu-btn-primary px-5 py-2.5 rounded-full text-xs font-bold text-white inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh CSV</span>
          </a>
        </div>
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="p-3.5 rounded-2xl bg-[#FCE8EE] text-[#A8244B] text-xs font-semibold"
        >
          {errorMsg}
        </div>
      )}

      {isLoading || !report ? (
        <div className="neu-surface-sm rounded-3xl p-6 text-xs text-[#6B535E]">
          Memuat rekap bulanan...
        </div>
      ) : (
        <>
          {/* 3 Kartu KPI Ringkas */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="neu-surface-sm rounded-3xl p-5">
              <p className="text-xs font-bold text-[#6B535E]">Total Kunjungan</p>
              <p className="text-3xl font-extrabold text-[#24151C] mt-1 tabular-nums">
                {report.summary.totalVisits}
              </p>
            </div>
            <div className="neu-surface-sm rounded-3xl p-5">
              <p className="text-xs font-bold text-[#6B535E]">
                Indikasi TB/U &lt; −2 SD
              </p>
              <p className="text-3xl font-extrabold text-[#B53D65] mt-1 tabular-nums">
                {report.summary.riskTbuCount}
              </p>
            </div>
            <div className="neu-surface-sm rounded-3xl p-5">
              <p className="text-xs font-bold text-[#6B535E]">
                Indikasi BB/U &lt; −2 SD
              </p>
              <p className="text-3xl font-extrabold text-[#A8244B] mt-1 tabular-nums">
                {report.summary.riskBbuCount}
              </p>
            </div>
          </section>

          {/* Tabel Register Anonim */}
          <section className="neu-surface rounded-[28px] p-6 overflow-x-auto">
            {report.register.length === 0 ? (
              <p className="text-xs text-[#543D48]">
                Belum ada catatan kunjungan pada periode yang dipilih.
              </p>
            ) : (
              <table className="w-full text-left border-collapse min-w-[640px]">
                <thead>
                  <tr className="border-b border-[#E5D2DA] text-[11px] font-bold uppercase tracking-wider text-[#6B535E]">
                    <th className="py-3 px-3">Tanggal</th>
                    <th className="py-3 px-3">Kode KMS / Nama Samaran</th>
                    <th className="py-3 px-3">Usia</th>
                    <th className="py-3 px-3">BB / TB</th>
                    <th className="py-3 px-3">BB/U</th>
                    <th className="py-3 px-3">TB/U</th>
                    <th className="py-3 px-3">Imunisasi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE1E7] text-xs">
                  {report.register.map((row) => (
                    <tr key={row.id}>
                      <td className="py-3 px-3 font-bold tabular-nums">
                        {row.visitDate.slice(0, 10)}
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-extrabold text-[#24151C] block">
                          {row.child.maskedName}
                        </span>
                        <span className="text-[11px] text-[#6B535E]">
                          {row.child.kmsCode} • {row.child.gender}
                        </span>
                      </td>
                      <td className="py-3 px-3 tabular-nums">{row.ageMonths} bln</td>
                      <td className="py-3 px-3 font-bold tabular-nums">
                        {formatIdNumber(row.weightKg)} kg / {formatIdNumber(row.heightCm)} cm
                      </td>
                      <td className="py-3 px-3 tabular-nums">
                        {row.statusBbu} ({formatZScore(row.zBbu)})
                      </td>
                      <td className="py-3 px-3 tabular-nums">
                        {row.statusTbu} ({formatZScore(row.zTbu)})
                      </td>
                      <td className="py-3 px-3">
                        {row.givenItems.length > 0 ? row.givenItems.join(", ") : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </>
      )}
    </div>
  );
}
