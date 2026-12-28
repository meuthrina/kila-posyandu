/**
 * Halaman Dashboard Monitoring & Rujukan Administrator Puskesmas (`/admin`) terhubung ke
 * `GET /api/admin/monitoring`, `GET /api/admin/monitoring/export`, `POST /api/admin/referrals`,
 * dan `PATCH /api/admin/referrals/[id]`.
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2D & 3.4) & docs/context/audit-etika-AI.md (UU PDP & OWASP CSV).
 */

"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, Flag, ShieldCheck } from "lucide-react";
import { formatZScore } from "@/lib/whoCalculator";

// Struktur kunjungan berisiko dari GET /api/admin/monitoring
interface AtRiskVisitRow {
  id: string;
  visitDate: string;
  ageMonths: number;
  zBbu: number;
  zTbu: number;
  statusBbu: string;
  statusTbu: string;
  child: {
    id: string;
    kmsCode: string;
    maskedName: string;
    gender: "L" | "P";
  };
  posyandu: {
    id: string;
    name: string;
    kelurahan: string;
  };
}

// Struktur rujukan dari GET /api/admin/monitoring
interface ReferralRow {
  id: string;
  reason: string;
  targetFacility: string;
  status: "OPEN" | "FOLLOWED_UP" | "CLOSED";
  notes: string | null;
  createdAt: string;
  child: {
    id: string;
    kmsCode: string;
    maskedName: string;
  };
  posyandu: {
    id: string;
    name: string;
  };
}

// Struktur respons monitoring lintas Posyandu
interface MonitoringResponse {
  kpi: {
    totalPosyandu: number;
    totalChildren: number;
    totalVisits: number;
    atRiskCount: number;
    openReferralsCount: number;
  };
  atRiskVisits: AtRiskVisitRow[];
  referrals: ReferralRow[];
}

// Struktur opsi filter Posyandu
interface PosyanduOption {
  id: string;
  name: string;
}

// Komponen utama Dashboard Monitoring & Rujukan Puskesmas
export default function AdminMonitoringPage() {
  const [posyanduOptions, setPosyanduOptions] = useState<PosyanduOption[]>([]);
  const [selectedPosId, setSelectedPosId] = useState<string>("");
  const [monthFilter, setMonthFilter] = useState<string>("");
  const [monitoring, setMonitoring] = useState<MonitoringResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Memuat daftar Posyandu untuk filter lintas wilayah
  useEffect(() => {
    let cancelled = false;
    const loadPos = async () => {
      try {
        const res = await fetch("/api/admin/posyandu");
        if (!res.ok) return;
        const json = (await res.json()) as { data?: PosyanduOption[] };
        if (!cancelled) setPosyanduOptions(json.data ?? []);
      } catch {
        // Biarkan filter default semua Posyandu
      }
    };
    void loadPos();
    return () => {
      cancelled = true;
    };
  }, []);

  // Memuat data monitoring lintas Posyandu sesuai filter
  const loadMonitoring = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedPosId) params.set("posyanduId", selectedPosId);
      if (monthFilter) params.set("month", monthFilter);
      const qs = params.toString() ? `?${params.toString()}` : "";
      const res = await fetch(`/api/admin/monitoring${qs}`);
      if (!res.ok) throw new Error("Gagal memuat monitoring.");
      const json = (await res.json()) as { data?: MonitoringResponse };
      setMonitoring(json.data ?? null);
    } catch {
      setFeedback({ type: "error", text: "Gagal memuat data monitoring lintas Posyandu." });
    } finally {
      setIsLoading(false);
    }
  }, [selectedPosId, monthFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadMonitoring();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadMonitoring]);

  // Menandai balita berisiko untuk dirujuk ke Puskesmas lewat POST /api/admin/referrals
  const handleCreateReferral = async (visit: AtRiskVisitRow) => {
    setFeedback(null);
    const res = await fetch("/api/admin/referrals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        childId: visit.child.id,
        visitId: visit.id,
        reason: `Indikasi skrining awal ${visit.statusTbu} (${formatZScore(visit.zTbu)})`,
        targetFacility: "Puskesmas Wilayah",
        notes: "Perlu konfirmasi klinis oleh Bidan / Tenaga Gizi Puskesmas.",
      }),
    });
    if (res.ok) {
      setFeedback({
        type: "success",
        text: `Rujukan untuk ${visit.child.maskedName} berhasil dicatat.`,
      });
      await loadMonitoring();
    } else {
      setFeedback({ type: "error", text: "Gagal mencatat rujukan baru." });
    }
  };

  // Memperbarui status tindak lanjut rujukan lewat PATCH /api/admin/referrals/[id]
  const handleUpdateReferralStatus = async (
    id: string,
    status: ReferralRow["status"]
  ) => {
    setFeedback(null);
    const res = await fetch(`/api/admin/referrals/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setFeedback({ type: "success", text: `Status rujukan diperbarui menjadi ${status}.` });
      await loadMonitoring();
    }
  };

  // URL ekspor CSV lintas wilayah tersanitasi
  const exportParams = new URLSearchParams();
  if (selectedPosId) exportParams.set("posyanduId", selectedPosId);
  if (monthFilter) exportParams.set("month", monthFilter);
  const exportUrl = `/api/admin/monitoring/export${exportParams.toString() ? `?${exportParams.toString()}` : ""}`;

  return (
    <div className="space-y-6">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
            Supervisi Wilayah • Administrator Puskesmas
          </p>
          <h1 className="kila-display text-3xl sm:text-4xl font-extrabold text-[#24151C] mt-1">
            Laporan &amp; Monitoring Lintas Posyandu
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedPosId}
            onChange={(e) => setSelectedPosId(e.target.value)}
            aria-label="Filter Posyandu"
            className="neu-inset rounded-2xl px-3.5 py-2.5 text-xs font-bold outline-none"
          >
            <option value="">Semua Posyandu</option>
            {posyanduOptions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <input
            type="month"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            aria-label="Filter bulan"
            className="neu-inset rounded-2xl px-3.5 py-2.5 text-xs font-bold outline-none"
          />

          <a
            href={exportUrl}
            className="neu-btn-primary px-4 py-2.5 rounded-full text-xs font-bold text-white inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Ekspor CSV</span>
          </a>
        </div>
      </section>

      {feedback && (
        <div
          role="status"
          className={`p-3.5 rounded-2xl text-xs font-semibold ${
            feedback.type === "error"
              ? "bg-[#FCE8EE] text-[#A8244B]"
              : "bg-[#E3F5EC] text-[#146E4B]"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {isLoading || !monitoring ? (
        <div className="neu-surface-sm rounded-3xl p-6 text-xs text-[#6B535E]">
          Memuat data monitoring lintas Posyandu...
        </div>
      ) : (
        <>
          {/* 4 Kartu KPI */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="neu-surface-sm rounded-3xl p-5">
              <p className="text-xs font-bold text-[#6B535E]">Posyandu Aktif</p>
              <p className="text-3xl font-extrabold text-[#24151C] mt-1 tabular-nums">
                {monitoring.kpi.totalPosyandu}
              </p>
            </div>
            <div className="neu-surface-sm rounded-3xl p-5">
              <p className="text-xs font-bold text-[#6B535E]">Total Balita</p>
              <p className="text-3xl font-extrabold text-[#24151C] mt-1 tabular-nums">
                {monitoring.kpi.totalChildren}
              </p>
            </div>
            <div className="neu-surface-sm rounded-3xl p-5">
              <p className="text-xs font-bold text-[#6B535E]">Kunjungan Berisiko</p>
              <p className="text-3xl font-extrabold text-[#B53D65] mt-1 tabular-nums">
                {monitoring.kpi.atRiskCount}
              </p>
            </div>
            <div className="neu-surface-sm rounded-3xl p-5">
              <p className="text-xs font-bold text-[#6B535E]">Rujukan Terbuka</p>
              <p className="text-3xl font-extrabold text-[#A8244B] mt-1 tabular-nums">
                {monitoring.kpi.openReferralsCount}
              </p>
            </div>
          </section>

          {/* Daftar Balita Indikasi Skrining Berisiko */}
          <section className="neu-surface rounded-[28px] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="kila-heading text-lg font-extrabold text-[#24151C]">
                Balita dengan Indikasi Skrining Berisiko (&lt; −2 SD)
              </h2>
              <span className="text-[11px] font-semibold text-[#6B535E] inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#B53D65]" />
                Identitas Tersamarkan (UU PDP)
              </span>
            </div>

            {monitoring.atRiskVisits.length === 0 ? (
              <p className="text-xs text-[#543D48]">
                Tidak ada kunjungan dengan indikasi risiko pada filter saat ini.
              </p>
            ) : (
              <div className="space-y-2.5">
                {monitoring.atRiskVisits.map((v) => (
                  <div
                    key={v.id}
                    className="neu-inset rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-extrabold text-[#24151C]">
                        {v.child.maskedName} ({v.child.kmsCode}) • {v.posyandu.name}
                      </p>
                      <p className="text-[#543D48] mt-0.5 tabular-nums">
                        {v.visitDate.slice(0, 10)} • Usia {v.ageMonths} bln • TB/U{" "}
                        {formatZScore(v.zTbu)} ({v.statusTbu}) • BB/U{" "}
                        {formatZScore(v.zBbu)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCreateReferral(v)}
                      className="neu-btn-primary px-4 py-2 rounded-full text-xs font-bold text-white inline-flex items-center gap-1.5 shrink-0"
                    >
                      <Flag className="w-3.5 h-3.5" />
                      <span>Tandai Rujukan</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Daftar Tindak Lanjut Rujukan */}
          <section className="neu-surface rounded-[28px] p-6 space-y-4">
            <h2 className="kila-heading text-lg font-extrabold text-[#24151C]">
              Status Tindak Lanjut Rujukan Puskesmas
            </h2>
            {monitoring.referrals.length === 0 ? (
              <p className="text-xs text-[#543D48]">Belum ada catatan rujukan.</p>
            ) : (
              <div className="space-y-2.5">
                {monitoring.referrals.map((ref) => (
                  <div
                    key={ref.id}
                    className="neu-inset rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-extrabold text-[#24151C]">
                        {ref.child.maskedName} ({ref.child.kmsCode}) • {ref.posyandu.name}
                      </p>
                      <p className="text-[#543D48] mt-0.5">
                        Tujuan: <strong>{ref.targetFacility}</strong> — {ref.reason}
                      </p>
                    </div>
                    <select
                      value={ref.status}
                      onChange={(e) =>
                        handleUpdateReferralStatus(
                          ref.id,
                          e.target.value as ReferralRow["status"]
                        )
                      }
                      aria-label={`Status rujukan ${ref.child.kmsCode}`}
                      className="neu-btn rounded-xl px-3 py-2 text-xs font-bold text-[#24151C] outline-none"
                    >
                      <option value="OPEN">OPEN</option>
                      <option value="FOLLOWED_UP">FOLLOWED_UP</option>
                      <option value="CLOSED">CLOSED</option>
                    </select>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
