"use client";

import { useMemo } from "react";
import { Download } from "lucide-react";
import { useKila } from "@/context/KilaContext";
import { computeWhoAssessment, formatIdNumber } from "@/lib/whoCalculator";
import StatusBadge from "@/components/StatusBadge";

export default function KaderRekapBulananPage() {
  const { currentUser, childrenData, whoStandards, showToast } = useKila();

  const posyanduId = currentUser?.posyanduId ?? "pos-melati-04";
  const posyanduName = currentUser?.posyanduName ?? "Posyandu Melati RW 04";

  const myChildren = useMemo(
    () => childrenData.filter((c) => c.posyanduId === posyanduId),
    [childrenData, posyanduId]
  );

  const rowsWithStatus = useMemo(
    () =>
      myChildren.map((c) => {
        const v = c.visits[0];
        const assessment = computeWhoAssessment({
          ageMonths: v.ageMonths,
          gender: c.gender,
          bb: v.bb,
          tb: v.tb,
          standards: whoStandards,
        });
        return { child: c, visit: v, status: assessment.overallStatus };
      }),
    [myChildren, whoStandards]
  );

  const normalCount = rowsWithStatus.filter(
    (r) => r.status === "Normal"
  ).length;
  const riskCount = rowsWithStatus.filter((r) => r.status !== "Normal").length;

  const handleExportCsv = () => {
    const headers = [
      "ID KMS",
      "Identitas Samaran",
      "Umur (Bln)",
      "BB (kg)",
      "TB (cm)",
      "Status Skrining",
      "Imunisasi & Vitamin",
    ];
    const rows = rowsWithStatus.map(({ child, visit, status }) => [
      child.id,
      child.maskedName,
      String(child.ageMonths),
      formatIdNumber(visit.bb),
      formatIdNumber(visit.tb),
      status,
      visit.given.length > 0 ? visit.given.join("; ") : "-",
    ]);
    const csv =
      "\uFEFF" +
      [headers, ...rows]
        .map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(","))
        .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rekap-bulanan-${posyanduId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Draf rekap bulanan Posyandu berhasil diunduh (.CSV).", "success");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
            Menu Kader • {posyanduName}
          </p>
          <h1 className="kila-display text-3xl sm:text-4xl font-extrabold text-[#24151C] mt-1">
            Rekap Bulanan Posyandu
          </h1>
          <p className="text-sm text-[#543D48] mt-1">
            Terbentuk otomatis dari entri Sekali Catat — siap dikirim ke
            Puskesmas tanpa menyalin ulang.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="neu-btn-primary px-5 py-3 rounded-full text-xs font-bold text-white inline-flex items-center gap-2"
        >
          <Download className="w-4 h-4" />
          <span>Ekspor Laporan (.CSV)</span>
        </button>
      </div>

      {/* Ringkasan Cepat Register */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="neu-surface-sm rounded-3xl p-5">
          <p className="text-xs font-bold text-[#6B535E]">
            Balita Tercatat Bulan Ini
          </p>
          <p className="text-3xl font-extrabold text-[#24151C] mt-1 tabular-nums">
            {rowsWithStatus.length}
          </p>
        </div>
        <div className="neu-surface-sm rounded-3xl p-5">
          <p className="text-xs font-bold text-[#6B535E]">
            Pertumbuhan Normal
          </p>
          <p className="text-3xl font-extrabold text-[#146E4B] mt-1 tabular-nums">
            {normalCount}
          </p>
        </div>
        <div className="neu-surface-sm rounded-3xl p-5">
          <p className="text-xs font-bold text-[#6B535E]">
            Perlu Pantau / Risiko Pendek
          </p>
          <p className="text-3xl font-extrabold text-[#A8244B] mt-1 tabular-nums">
            {riskCount}
          </p>
        </div>
      </div>

      <div className="neu-surface rounded-[28px] p-6 overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[600px]">
          <thead>
            <tr className="border-b border-[#E5D2DA] text-[11px] font-bold uppercase tracking-wider text-[#6B535E]">
              <th className="py-3 px-3">ID KMS</th>
              <th className="py-3 px-3">Identitas Samaran</th>
              <th className="py-3 px-3">Umur</th>
              <th className="py-3 px-3">BB / TB</th>
              <th className="py-3 px-3">Hasil Skrining</th>
              <th className="py-3 px-3">Pemberian</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFE1E7] text-xs">
            {rowsWithStatus.map(({ child, visit, status }) => (
              <tr key={child.id}>
                <td className="py-3.5 px-3 font-bold text-[#24151C] tabular-nums">
                  {child.id}
                </td>
                <td className="py-3.5 px-3 font-semibold text-[#24151C]">
                  {child.maskedName}
                </td>
                <td className="py-3.5 px-3 text-[#543D48] tabular-nums">
                  {child.ageMonths} bln
                </td>
                <td className="py-3.5 px-3 font-bold tabular-nums">
                  {formatIdNumber(visit.bb)} kg • {formatIdNumber(visit.tb)} cm
                </td>
                <td className="py-3.5 px-3">
                  <StatusBadge status={status} />
                </td>
                <td className="py-3.5 px-3 text-[#543D48]">
                  {visit.given.length > 0 ? visit.given.join(", ") : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
