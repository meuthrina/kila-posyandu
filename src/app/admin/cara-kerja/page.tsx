"use client";

import React, { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useKila } from "@/context/KilaContext";

export default function AdminCaraKerjaPage() {
  const {
    howItWorks,
    updateHowItWorksStep,
    addHowItWorksStep,
    deleteHowItWorksStep,
    showToast,
  } = useKila();

  const [newRoleTag, setNewRoleTag] = useState<string>("");
  const [newTitle, setNewTitle] = useState<string>("");
  const [newDesc, setNewDesc] = useState<string>("");

  const handleAddStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleTag.trim() || !newTitle.trim() || !newDesc.trim()) return;
    const nextNumber = String(howItWorks.length + 1).padStart(2, "0");
    addHowItWorksStep({
      roleTag: newRoleTag.trim(),
      stepNumber: nextNumber,
      title: newTitle.trim(),
      description: newDesc.trim(),
    });
    setNewRoleTag("");
    setNewTitle("");
    setNewDesc("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
            CMS Panduan Pengguna
          </p>
          <h1 className="kila-display text-3xl font-extrabold text-[#24151C] mt-1">
            Kelola Cara Kerja Aplikasi
          </h1>
          <p className="text-xs text-[#543D48] mt-1">
            Perubahan pada alur kerja ini langsung memperbarui halaman publik{" "}
            <strong>Cara Kerja</strong>.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            showToast(
              "Perubahan konten Cara Kerja berhasil disimpan.",
              "success"
            )
          }
          className="neu-btn-primary px-5 py-2.5 rounded-full text-xs font-bold text-white"
        >
          Simpan Semua
        </button>
      </div>

      {/* Daftar Tahapan Saat Ini (Live Editable) */}
      <div className="space-y-4">
        {howItWorks.map((step) => (
          <div
            key={step.id}
            className="neu-surface rounded-[28px] p-6 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-extrabold text-[#B53D65] tabular-nums">
                Tahap {step.stepNumber}
              </span>
              {howItWorks.length > 1 && (
                <button
                  type="button"
                  onClick={() => deleteHowItWorksStep(step.id)}
                  className="neu-btn p-2 rounded-xl text-[#A8244B]"
                  aria-label={`Hapus tahap ${step.title}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-2">
                <label className="block font-bold mb-1">No. Urut</label>
                <input
                  type="text"
                  value={step.stepNumber}
                  onChange={(e) =>
                    updateHowItWorksStep(step.id, "stepNumber", e.target.value)
                  }
                  className="w-full neu-inset rounded-2xl px-3.5 py-2.5 font-extrabold tabular-nums outline-none"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="block font-bold mb-1">Label Peran</label>
                <input
                  type="text"
                  value={step.roleTag}
                  onChange={(e) =>
                    updateHowItWorksStep(step.id, "roleTag", e.target.value)
                  }
                  className="w-full neu-inset rounded-2xl px-4 py-2.5 font-bold outline-none"
                />
              </div>
              <div className="sm:col-span-6">
                <label className="block font-bold mb-1">Judul Tahapan</label>
                <input
                  type="text"
                  value={step.title}
                  onChange={(e) =>
                    updateHowItWorksStep(step.id, "title", e.target.value)
                  }
                  className="w-full neu-inset rounded-2xl px-4 py-2.5 font-bold outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold mb-1">
                Deskripsi Alur Kerja
              </label>
              <textarea
                rows={2}
                value={step.description}
                onChange={(e) =>
                  updateHowItWorksStep(step.id, "description", e.target.value)
                }
                className="w-full neu-inset rounded-2xl px-4 py-2.5 font-medium outline-none"
              />
            </div>
          </div>
        ))}
      </div>

      {/* Tambah Tahapan Baru */}
      <form
        onSubmit={handleAddStep}
        className="neu-surface-sm rounded-[28px] p-6 space-y-4 text-xs"
      >
        <h2 className="kila-heading text-base font-extrabold text-[#24151C]">
          + Tambah Tahapan Cara Kerja Baru
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-bold mb-1">Label Peran</label>
            <input
              type="text"
              value={newRoleTag}
              onChange={(e) => setNewRoleTag(e.target.value)}
              placeholder="Contoh: Bidan Desa"
              className="w-full neu-inset rounded-2xl px-4 py-2.5 font-semibold outline-none"
              required
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Judul Tahapan</label>
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Contoh: Validasi Klinis & Konseling Gizi"
              className="w-full neu-inset rounded-2xl px-4 py-2.5 font-semibold outline-none"
              required
            />
          </div>
        </div>
        <div>
          <label className="block font-bold mb-1">Deskripsi Alur Kerja</label>
          <textarea
            rows={2}
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Jelaskan alur kerja peran tersebut..."
            className="w-full neu-inset rounded-2xl px-4 py-2.5 font-medium outline-none"
            required
          />
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            className="neu-btn px-5 py-2.5 rounded-full font-bold text-[#B53D65] inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Tambahkan Tahapan</span>
          </button>
        </div>
      </form>
    </div>
  );
}
