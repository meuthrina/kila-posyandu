/**
 * Halaman CMS Standar Penilaian WHO khusus Admin (`/admin/standar-who`) terhubung ke
 * `GET /api/admin/who-standards` dan `PATCH /api/admin/who-standards/[id]`.
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2D — audit updatedById & updatedAt),
 *        docs/context/audit-etika-AI.md (R1 — WHO deterministik Permenkes No. 2/2020, bukan AI).
 */

"use client";

import { useCallback, useEffect, useState } from "react";
import { Save, ShieldCheck } from "lucide-react";

// Struktur satu baris standar referensi WHO dari API Admin
interface AdminWhoStandardRow {
  id: string;
  indicator: "BBU" | "TBU" | "BBTB";
  version: string;
  lowThresholdSd: number;
  highThresholdSd: number;
  label: string;
  note: string;
  updatedAt: string;
  updatedBy: {
    id: string;
    name: string;
    email: string;
  };
}

// Komponen halaman CMS Standar Referensi Skrining WHO (Deterministik Non-AI)
export default function AdminStandarWhoPage() {
  const [standards, setStandards] = useState<AdminWhoStandardRow[]>([]);
  const [drafts, setDrafts] = useState<
    Record<string, { lowThresholdSd: number; highThresholdSd: number; note: string }>
  >({});
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Memuat seluruh ambang standar WHO dari GET /api/admin/who-standards
  const loadStandards = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/who-standards");
      if (!res.ok) throw new Error("Gagal memuat standar WHO.");
      const json = (await res.json()) as { data?: AdminWhoStandardRow[] };
      const loaded = json.data ?? [];
      setStandards(loaded);
      const nextDrafts: Record<
        string,
        { lowThresholdSd: number; highThresholdSd: number; note: string }
      > = {};
      for (const s of loaded) {
        nextDrafts[s.id] = {
          lowThresholdSd: s.lowThresholdSd,
          highThresholdSd: s.highThresholdSd,
          note: s.note,
        };
      }
      setDrafts(nextDrafts);
    } catch {
      setFeedback({ type: "error", text: "Gagal memuat standar referensi WHO." });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadStandards();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadStandards]);

  // Menyimpan pembaruan satu ambang standar WHO (mencatat updatedById & updatedAt di server)
  const handleSaveRow = async (id: string) => {
    const draft = drafts[id];
    if (!draft) return;
    setFeedback(null);
    setSavingId(id);
    try {
      const res = await fetch(`/api/admin/who-standards/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: "error", text: json.error ?? "Gagal memperbarui standar WHO." });
        return;
      }
      setFeedback({
        type: "success",
        text: "Standar WHO berhasil diperbarui beserta jejak audit pembaru.",
      });
      await loadStandards();
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <section>
        <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
          Konfigurasi Referensi Klinis • Administrator
        </p>
        <h1 className="kila-display text-3xl font-extrabold text-[#24151C] mt-1">
          Standar Penilaian WHO (Permenkes No. 2/2020)
        </h1>
      </section>

      <div className="neu-surface-sm rounded-3xl p-4 flex items-start gap-3 text-xs text-[#543D48]">
        <ShieldCheck className="w-5 h-5 text-[#B53D65] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Kalkulasi BB/U, TB/U, dan BB/TB adalah{" "}
          <strong>algoritma deterministik (bukan AI)</strong> yang berfungsi
          sebagai indikasi skrining awal, bukan diagnosis klinis final. Halaman
          ini mengelola <strong>metadata referensi &amp; catatan audit Puskesmas</strong>;
          rumus Z-score inti di server tetap mengunci standar deterministik
          Permenkes RI No. 2/2020 agar perubahan teks tidak merusak hasil
          skrining lintas Posyandu.
        </p>
      </div>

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

      {isLoading ? (
        <div className="neu-surface-sm rounded-3xl p-6 text-xs text-[#6B535E]">
          Memuat konfigurasi standar WHO...
        </div>
      ) : (
        <div className="space-y-4">
          {standards.map((std) => {
            const draft = drafts[std.id] ?? {
              lowThresholdSd: std.lowThresholdSd,
              highThresholdSd: std.highThresholdSd,
              note: std.note,
            };
            return (
              <div
                key={std.id}
                className="neu-surface rounded-[28px] p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="px-2.5 py-1 rounded-full bg-[#F2DCE4] text-[#9E2B52] text-[11px] font-bold">
                      {std.indicator} • {std.version}
                    </span>
                    <h2 className="text-base font-extrabold text-[#24151C] mt-1.5">
                      {std.label}
                    </h2>
                  </div>
                  <p className="text-[11px] text-[#6B535E] tabular-nums">
                    Diperbarui oleh <strong>{std.updatedBy.name}</strong> •{" "}
                    {new Date(std.updatedAt).toLocaleString("id-ID")}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-bold mb-1">
                      Batas Bawah (SD)
                    </label>
                    <input
                      type="number"
                      step={0.1}
                      value={draft.lowThresholdSd}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [std.id]: {
                            ...draft,
                            lowThresholdSd: Number(e.target.value),
                          },
                        }))
                      }
                      className="w-full neu-inset rounded-2xl px-3 py-2 text-xs font-bold outline-none tabular-nums"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-bold mb-1">
                      Batas Atas (SD)
                    </label>
                    <input
                      type="number"
                      step={0.1}
                      value={draft.highThresholdSd}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [std.id]: {
                            ...draft,
                            highThresholdSd: Number(e.target.value),
                          },
                        }))
                      }
                      className="w-full neu-inset rounded-2xl px-3 py-2 text-xs font-bold outline-none tabular-nums"
                    />
                  </div>
                  <div className="md:col-span-6">
                    <label className="block text-[11px] font-bold mb-1">
                      Catatan &amp; Disclaimer Skrining
                    </label>
                    <input
                      type="text"
                      value={draft.note}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [std.id]: { ...draft, note: e.target.value },
                        }))
                      }
                      className="w-full neu-inset rounded-2xl px-3.5 py-2 text-xs font-semibold outline-none"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <button
                      type="button"
                      disabled={savingId === std.id}
                      onClick={() => handleSaveRow(std.id)}
                      className="w-full neu-btn-primary py-2.5 rounded-2xl text-xs font-bold text-white inline-flex items-center justify-center gap-1 disabled:opacity-60"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{savingId === std.id ? "Menyimpan..." : "Simpan"}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
