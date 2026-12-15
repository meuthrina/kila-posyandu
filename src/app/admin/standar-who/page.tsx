"use client";

import React from "react";
import { useKila } from "@/context/KilaContext";
import { INITIAL_WHO_STANDARDS } from "@/data/mockKila";

export default function AdminStandarWhoPage() {
  const { whoStandards, setWhoStandards, updateWhoStandards } = useKila();

  const handleSaveStandards = (e: React.FormEvent) => {
    e.preventDefault();
    updateWhoStandards(whoStandards);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
            Parameter Klinis &amp; Regulasi
          </p>
          <h1 className="kila-display text-3xl font-extrabold text-[#24151C] mt-1">
            Standar Penilaian Gizi WHO
          </h1>
          <p className="text-xs text-[#543D48] mt-1">
            Mengatur ambang batas kalkulasi otomatis Z-score (BB/U, TB/U, BB/TB)
            berdasarkan Permenkes No. 2/2020 serta teks disclaimer medis.
          </p>
        </div>

        <button
          type="button"
          onClick={() => updateWhoStandards(INITIAL_WHO_STANDARDS)}
          className="neu-btn px-4 py-2.5 rounded-full text-xs font-bold text-[#543D48]"
        >
          Kembalikan Default Permenkes
        </button>
      </div>

      <form
        onSubmit={handleSaveStandards}
        className="neu-surface rounded-[28px] p-6 space-y-5 text-xs"
      >
        <div>
          <label className="block font-bold mb-1">
            Dasar Regulasi &amp; Kurva Rujukan
          </label>
          <input
            type="text"
            value={whoStandards.referenceDoc}
            onChange={(e) =>
              setWhoStandards((s) => ({ ...s, referenceDoc: e.target.value }))
            }
            className="w-full neu-inset rounded-2xl px-4 py-3 font-semibold outline-none"
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block font-bold mb-1">
              Batas Sangat Kurang / Pendek (SD)
            </label>
            <input
              type="number"
              step="0.1"
              value={whoStandards.severeCutoff}
              onChange={(e) =>
                setWhoStandards((s) => ({
                  ...s,
                  severeCutoff: Number(e.target.value),
                }))
              }
              className="w-full neu-inset rounded-2xl px-4 py-2.5 font-extrabold tabular-nums outline-none"
              required
            />
          </div>

          <div>
            <label className="block font-bold mb-1">
              Batas Risiko Stunting / Kurang (SD)
            </label>
            <input
              type="number"
              step="0.1"
              value={whoStandards.riskCutoff}
              onChange={(e) =>
                setWhoStandards((s) => ({
                  ...s,
                  riskCutoff: Number(e.target.value),
                }))
              }
              className="w-full neu-inset rounded-2xl px-4 py-2.5 font-extrabold tabular-nums outline-none"
              required
            />
          </div>

          <div>
            <label className="block font-bold mb-1">
              Ambang Peringatan Dini (SD)
            </label>
            <input
              type="number"
              step="0.1"
              value={whoStandards.watchCutoff}
              onChange={(e) =>
                setWhoStandards((s) => ({
                  ...s,
                  watchCutoff: Number(e.target.value),
                }))
              }
              className="w-full neu-inset rounded-2xl px-4 py-2.5 font-extrabold tabular-nums outline-none"
              required
            />
          </div>

          <div>
            <label className="block font-bold mb-1">
              Batas Gizi Lebih (SD)
            </label>
            <input
              type="number"
              step="0.1"
              value={whoStandards.overCutoff}
              onChange={(e) =>
                setWhoStandards((s) => ({
                  ...s,
                  overCutoff: Number(e.target.value),
                }))
              }
              className="w-full neu-inset rounded-2xl px-4 py-2.5 font-extrabold tabular-nums outline-none"
              required
            />
          </div>
        </div>

        <div>
          <label className="block font-bold mb-1">
            Disclaimer Klinis Wajib (Ditampilkan pada KMS Digital, Tentang,
            &amp; Sekali Catat)
          </label>
          <textarea
            rows={3}
            value={whoStandards.clinicalDisclaimer}
            onChange={(e) =>
              setWhoStandards((s) => ({
                ...s,
                clinicalDisclaimer: e.target.value,
              }))
            }
            className="w-full neu-inset rounded-2xl px-4 py-3 font-medium outline-none"
            required
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="neu-btn-primary px-6 py-3 rounded-full font-bold text-white"
          >
            Simpan Parameter Standar WHO
          </button>
        </div>
      </form>
    </div>
  );
}
