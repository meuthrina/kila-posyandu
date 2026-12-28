/**
 * Halaman CMS Kelola Cara Kerja khusus Admin (`/admin/cara-kerja`) terhubung ke
 * `GET/POST /api/admin/how-it-works` dan `PATCH/DELETE /api/admin/how-it-works/[id]`.
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2D).
 */

"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import StatusBadge from "@/components/StatusBadge";

// Struktur tahapan Cara Kerja dari API Admin
interface AdminHowItWorksRow {
  id: string;
  stepOrder: number;
  title: string;
  description: string;
  audience: "PUBLIK" | "KADER" | "PUSKESMAS";
  isActive: boolean;
}

// Komponen halaman CMS Tahapan Cara Kerja
export default function AdminCaraKerjaPage() {
  const [steps, setSteps] = useState<AdminHowItWorksRow[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // State form tambah tahapan baru
  const [stepOrder, setStepOrder] = useState<number>(4);
  const [title, setTitle] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [audience, setAudience] = useState<AdminHowItWorksRow["audience"]>("PUBLIK");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Memuat seluruh tahapan dari GET /api/admin/how-it-works
  const loadSteps = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/how-it-works");
      if (!res.ok) throw new Error("Gagal memuat tahapan.");
      const json = (await res.json()) as { data?: AdminHowItWorksRow[] };
      const loaded = json.data ?? [];
      setSteps(loaded);
      setStepOrder(loaded.length + 1);
    } catch {
      setFeedback({ type: "error", text: "Gagal memuat daftar tahapan Cara Kerja." });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadSteps();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadSteps]);

  // Menambahkan tahapan baru lewat POST /api/admin/how-it-works
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/how-it-works", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stepOrder,
          title: title.trim(),
          description: description.trim(),
          audience,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: "error", text: json.error ?? "Gagal menambah tahapan." });
        return;
      }
      setTitle("");
      setDescription("");
      setFeedback({ type: "success", text: "Tahapan Cara Kerja berhasil ditambahkan." });
      await loadSteps();
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle status aktif tahapan lewat PATCH /api/admin/how-it-works/[id]
  const handleToggleActive = async (step: AdminHowItWorksRow) => {
    const res = await fetch(`/api/admin/how-it-works/${encodeURIComponent(step.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !step.isActive }),
    });
    if (res.ok) {
      setFeedback({ type: "success", text: "Status tahapan diperbarui." });
      await loadSteps();
    }
  };

  // Menghapus tahapan lewat DELETE /api/admin/how-it-works/[id]
  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/admin/how-it-works/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setFeedback({ type: "success", text: "Tahapan berhasil dihapus." });
      await loadSteps();
    }
  };

  return (
    <div className="space-y-6">
      <section>
        <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
          CMS Panduan • Administrator
        </p>
        <h1 className="kila-display text-3xl font-extrabold text-[#24151C] mt-1">
          Kelola Tahapan Cara Kerja
        </h1>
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

      <form
        onSubmit={handleCreate}
        className="neu-surface rounded-[28px] p-6 space-y-3.5"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
          <input
            type="number"
            min={1}
            max={99}
            value={stepOrder}
            onChange={(e) => setStepOrder(Number(e.target.value))}
            className="md:col-span-2 neu-inset rounded-2xl px-4 py-2.5 text-xs font-bold outline-none tabular-nums"
            required
          />
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Judul tahapan"
            className="md:col-span-7 neu-inset rounded-2xl px-4 py-2.5 text-xs font-semibold outline-none"
            required
          />
          <select
            value={audience}
            onChange={(e) =>
              setAudience(e.target.value as AdminHowItWorksRow["audience"])
            }
            className="md:col-span-3 neu-inset rounded-2xl px-3 py-2.5 text-xs font-bold outline-none"
          >
            <option value="PUBLIK">PUBLIK</option>
            <option value="KADER">KADER</option>
            <option value="PUSKESMAS">PUSKESMAS</option>
          </select>
        </div>
        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Deskripsi singkat langkah (min. 10 karakter)"
          className="w-full neu-inset rounded-2xl px-4 py-2.5 text-xs font-semibold outline-none"
          required
        />
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="neu-btn-primary px-5 py-2.5 rounded-full text-xs font-bold text-white inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Tahapan</span>
          </button>
        </div>
      </form>

      {isLoading ? (
        <div className="neu-surface-sm rounded-3xl p-6 text-xs text-[#6B535E]">
          Memuat tahapan Cara Kerja...
        </div>
      ) : (
        <div className="space-y-3">
          {steps.map((st) => (
            <div
              key={st.id}
              className="neu-surface-sm rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-[11px] font-bold">
                  <span className="text-[#B53D65] tabular-nums">
                    Langkah #{st.stepOrder} • {st.audience}
                  </span>
                  <StatusBadge status={st.isActive ? "Aktif" : "Nonaktif"} />
                </div>
                <h2 className="text-sm font-extrabold text-[#24151C]">
                  {st.title}
                </h2>
                <p className="text-xs text-[#543D48]">{st.description}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggleActive(st)}
                  className="neu-btn px-3.5 py-2 rounded-xl text-xs font-bold text-[#B53D65]"
                >
                  {st.isActive ? "Nonaktifkan" : "Aktifkan"}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(st.id)}
                  className="neu-btn p-2 rounded-xl text-[#A8244B]"
                  aria-label={`Hapus ${st.title}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
