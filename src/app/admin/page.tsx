"use client";

import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { useKila } from "@/context/KilaContext";
import { computeWhoAssessment, formatIdNumber } from "@/lib/whoCalculator";
import StatusBadge from "@/components/StatusBadge";

function extractMonthLabel(dateStr: string): string {
  const parts = dateStr.trim().split(/\s+/);
  if (parts.length >= 3) {
    return `${parts[1]} ${parts[2]}`;
  }
  return dateStr;
}

export default function AdminLaporanPage() {
  const {
    posyanduList,
    childrenData,
    whoStandards,
    toggleChildReferral,
    showToast,
  } = useKila();

  const [filterPos, setFilterPos] = useState<string>("ALL");
  const [filterMonth, setFilterMonth] = useState<string>("ALL");

  const availableMonths = useMemo(() => {
    const monthSet = new Set<string>();
    childrenData.forEach((c) => {
      c.visits.forEach((v) => monthSet.add(extractMonthLabel(v.date)));
    });
    return Array.from(monthSet);
  }, [childrenData]);

  const rows = useMemo(() => {
    return childrenData
      .filter((c) => filterPos === "ALL" || c.posyanduId === filterPos)
      .map((c) => {
        const visit =
          filterMonth === "ALL"
            ? c.visits[0]
            : c.visits.find((v) => extractMonthLabel(v.date) === filterMonth);
        if (!visit) return null;

        const assessment = computeWhoAssessment({
          ageMonths: visit.ageMonths,
          gender: c.gender,
          bb: visit.bb,
          tb: visit.tb,
          standards: whoStandards,
        });

        const posName =
          posyanduList.find((p) => p.id === c.posyanduId)?.name ?? c.posyanduId;

        return {
          child: c,
          visit,
          posName,
          status: assessment.overallStatus,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [childrenData, filterPos, filterMonth, whoStandards, posyanduList]);

  const riskRows = rows.filter((r) => r.status !== "Normal");
  const referredRows = rows.filter((r) => r.child.referred);

  const exportCsv = () => {
    const headers = [
      "ID KMS (Anonim)",
      "Posyandu",
      "Periode Ukur",
      "Umur (Bln)",
      "BB (kg)",
      "TB (cm)",
      "Hasil Skrining WHO",
      "Status Rujukan",
    ];
    const data = rows.map((r) => [
      r.child.id,
      r.posName,
      r.visit.date,
      String(r.visit.ageMonths),
      formatIdNumber(r.visit.bb),
      formatIdNumber(r.visit.tb),
      r.status,
      r.child.referred ? "Sudah Dirujuk" : "Pemantauan",
    ]);
    const csv =
      "\uFEFF" +
      [headers, ...data]
        .map((row) =>
          row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
        )
        .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "laporan-puskesmas-cilegon.csv";
    a.click();
    URL.revokeObjectURL(url);
    showToast(
      "Laporan agregat Puskesmas berhasil diekspor ke .CSV.",
      "success"
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
            Supervisi Mitra Puskesmas
          </p>
          <h1 className="kila-display text-3xl font-extrabold text-[#24151C] mt-1">
            Laporan &amp; Monitoring Lintas Posyandu
          </h1>
          <p className="text-xs text-[#543D48] mt-1">
            Pemantauan agregat pertumbuhan balita, deteksi dini risiko stunting,
            serta tindak lanjut rujukan Puskesmas Kota Cilegon.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter wilayah Posyandu"
            value={filterPos}
            onChange={(e) => setFilterPos(e.target.value)}
            className="neu-inset rounded-2xl px-3.5 py-2.5 text-xs font-bold outline-none"
          >
            <option value="ALL">Semua Wilayah ({posyanduList.length})</option>
            {posyanduList.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter bulan pengukuran"
            value={filterMonth}
            onChange={(e) => setFilterMonth(e.target.value)}
            className="neu-inset rounded-2xl px-3.5 py-2.5 text-xs font-bold outline-none"
          >
            <option value="ALL">Bulan Terbaru</option>
            {availableMonths.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={exportCsv}
            className="neu-btn-primary px-4 py-2.5 rounded-full text-xs font-bold text-white inline-flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            <span>Ekspor .CSV</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Lintas Posyandu */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="neu-surface-sm rounded-3xl p-5">
          <p className="text-xs font-bold text-[#6B535E]">Posyandu Binaan</p>
          <p className="text-3xl font-extrabold text-[#24151C] mt-1 tabular-nums">
            {posyanduList.length}
          </p>
          <p className="text-[11px] text-[#B53D65] font-semibold mt-1">
            Wilayah Kota Cilegon
          </p>
        </div>

        <div className="neu-surface-sm rounded-3xl p-5">
          <p className="text-xs font-bold text-[#6B535E]">Balita Terfilter</p>
          <p className="text-3xl font-extrabold text-[#24151C] mt-1 tabular-nums">
            {rows.length}
          </p>
          <p className="text-[11px] text-[#6B535E] mt-1">
            Data anonim sesuai UU PDP
          </p>
        </div>

        <div className="neu-surface-sm rounded-3xl p-5">
          <p className="text-xs font-bold text-[#6B535E]">
            Perlu Pantau / Berisiko
          </p>
          <p className="text-3xl font-extrabold text-[#A8244B] mt-1 tabular-nums">
            {riskRows.length}
          </p>
          <p className="text-[11px] text-[#6B535E] mt-1 tabular-nums">
            Ambang &lt; {formatIdNumber(whoStandards.watchCutoff)} SD
          </p>
        </div>

        <div className="neu-surface-sm rounded-3xl p-5">
          <p className="text-xs font-bold text-[#6B535E]">
            Tindak Lanjut Rujukan
          </p>
          <p className="text-3xl font-extrabold text-[#146E4B] mt-1 tabular-nums">
            {referredRows.length}
          </p>
          <p className="text-[11px] text-[#146E4B] font-semibold mt-1">
            Didampingi Bidan / Puskesmas
          </p>
        </div>
      </div>

      {/* Tabel Monitoring Lintas Posyandu */}
      <div className="neu-surface rounded-[28px] p-6 overflow-x-auto">
        {rows.length === 0 ? (
          <p className="text-xs text-[#543D48] py-4">
            Tidak ada catatan pengukuran pada kombinasi filter wilayah dan bulan
            ini.
          </p>
        ) : (
          <table className="w-full text-left border-collapse min-w-[660px]">
            <thead>
              <tr className="border-b border-[#E5D2DA] text-[11px] font-bold uppercase tracking-wider text-[#6B535E]">
                <th className="py-3 px-3">ID KMS (Anonim)</th>
                <th className="py-3 px-3">Posyandu</th>
                <th className="py-3 px-3">Tanggal Ukur</th>
                <th className="py-3 px-3">Umur</th>
                <th className="py-3 px-3">BB / TB</th>
                <th className="py-3 px-3">Hasil Skrining</th>
                <th className="py-3 px-3 text-right">Tindak Lanjut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE1E7] text-xs">
              {rows.map(({ child, visit, posName, status }) => (
                <tr key={`${child.id}-${visit.id}`}>
                  <td className="py-3.5 px-3 font-extrabold text-[#24151C] tabular-nums">
                    {child.id}
                  </td>
                  <td className="py-3.5 px-3 text-[#543D48] font-semibold">
                    {posName}
                  </td>
                  <td className="py-3.5 px-3 text-[#543D48]">{visit.date}</td>
                  <td className="py-3.5 px-3 tabular-nums">
                    {visit.ageMonths} bln
                  </td>
                  <td className="py-3.5 px-3 font-bold tabular-nums">
                    {formatIdNumber(visit.bb)} kg • {formatIdNumber(visit.tb)}{" "}
                    cm
                  </td>
                  <td className="py-3.5 px-3">
                    <StatusBadge status={status} />
                  </td>
                  <td className="py-3.5 px-3 text-right">
                    {status !== "Normal" ? (
                      <button
                        type="button"
                        onClick={() => toggleChildReferral(child.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                          child.referred
                            ? "bg-[#E6F6EF] text-[#146E4B] border-[#C5EAD9]"
                            : "bg-[#FCE8EE] text-[#A8244B] border-[#F5C6D4]"
                        }`}
                      >
                        {child.referred ? "✓ Sudah Dirujuk" : "Tandai Rujukan"}
                      </button>
                    ) : (
                      <span className="text-[#6B535E]">Normal</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
