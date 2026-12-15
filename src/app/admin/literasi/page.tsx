"use client";

import React, { useState } from "react";
import { Edit3, Trash2 } from "lucide-react";
import { useKila } from "@/context/KilaContext";
import type { LiteracyArticle } from "@/data/mockKila";
import StatusBadge from "@/components/StatusBadge";

export default function AdminLiterasiPage() {
  const {
    articles,
    addArticle,
    updateArticle,
    toggleArticlePublish,
    deleteArticle,
  } = useKila();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState<string>("");
  const [category, setCategory] = useState<string>("Pencegahan Stunting");
  const [summary, setSummary] = useState<string>("");
  const [bodyText, setBodyText] = useState<string>("");

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setCategory("Pencegahan Stunting");
    setSummary("");
    setBodyText("");
  };

  const startEditing = (art: LiteracyArticle) => {
    setEditingId(art.id);
    setTitle(art.title);
    setCategory(art.category);
    setSummary(art.summary);
    setBodyText(art.content.join("\n\n"));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !bodyText.trim()) return;

    if (editingId) {
      const paragraphs = bodyText
        .split("\n")
        .map((p) => p.trim())
        .filter(Boolean);
      updateArticle(editingId, {
        title: title.trim(),
        category,
        summary: summary.trim() || bodyText.trim().slice(0, 110) + "...",
        content: paragraphs,
      });
      resetForm();
      return;
    }

    addArticle({
      title,
      category,
      summary,
      bodyText,
    });
    resetForm();
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
          CMS Konten Edukasi
        </p>
        <h1 className="kila-display text-3xl font-extrabold text-[#24151C] mt-1">
          Kelola Literasi &amp; Artikel
        </h1>
        <p className="text-xs text-[#543D48] mt-1">
          Tambah, sunting, sembunyikan draf, atau hapus artikel edukasi gizi
          1000 HPK &amp; pencegahan stunting pada portal publik.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="neu-surface rounded-[28px] p-6 space-y-4 text-xs"
      >
        <div className="flex items-center justify-between">
          <h2 className="kila-heading text-base font-extrabold text-[#24151C]">
            {editingId ? "Edit Artikel Literasi" : "+ Tulis Artikel Baru"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="neu-btn px-3.5 py-1.5 rounded-full text-xs font-bold text-[#543D48]"
            >
              Batal Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
          <div className="sm:col-span-8">
            <label className="block font-bold mb-1">
              Judul Artikel / Berita
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Pentingnya Pemantauan Lingkar Kepala pada 1000 HPK"
              className="w-full neu-inset rounded-2xl px-4 py-2.5 font-semibold outline-none"
              required
            />
          </div>
          <div className="sm:col-span-4">
            <label className="block font-bold mb-1">Kategori</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full neu-inset rounded-2xl px-4 py-2.5 font-bold outline-none"
            >
              <option value="Pencegahan Stunting">Pencegahan Stunting</option>
              <option value="Nutrisi 1000 HPK">Nutrisi 1000 HPK</option>
              <option value="Imunisasi Dasar">Imunisasi Dasar</option>
              <option value="Berita Posyandu">Berita Posyandu</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block font-bold mb-1">Ringkasan Singkat</label>
          <input
            type="text"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Ringkasan satu kalimat untuk kartu pratinjau..."
            className="w-full neu-inset rounded-2xl px-4 py-2.5 font-semibold outline-none"
          />
        </div>

        <div>
          <label className="block font-bold mb-1">
            Isi Artikel Lengkap (Pisahkan paragraf dengan baris baru)
          </label>
          <textarea
            rows={4}
            value={bodyText}
            onChange={(e) => setBodyText(e.target.value)}
            placeholder="Tulis paragraf artikel edukasi di sini..."
            className="w-full neu-inset rounded-2xl px-4 py-3 font-medium outline-none"
            required
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="neu-btn-primary px-6 py-3 rounded-full font-bold text-white"
          >
            {editingId
              ? "Simpan Perubahan Artikel"
              : "Terbitkan Artikel ke Publik"}
          </button>
        </div>
      </form>

      <div className="space-y-3">
        {articles.map((art) => (
          <div
            key={art.id}
            className="neu-surface-sm rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4"
          >
            <div className="space-y-1 max-w-xl">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-[#B53D65]">
                  {art.category} • {art.date}
                </span>
                <StatusBadge status={art.published ? "Publik" : "Draf"} />
              </div>
              <h3 className="text-sm font-extrabold text-[#24151C]">
                {art.title}
              </h3>
              <p className="text-xs text-[#543D48] line-clamp-1">
                {art.summary}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => startEditing(art)}
                className="neu-btn px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 text-[#24151C]"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#B53D65]" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => toggleArticlePublish(art.id)}
                className="neu-btn px-3.5 py-2 rounded-xl text-xs font-bold"
              >
                {art.published ? "Sembunyikan" : "Publikasikan"}
              </button>
              <button
                type="button"
                onClick={() => deleteArticle(art.id)}
                className="neu-btn p-2 rounded-xl text-[#A8244B]"
                aria-label={`Hapus artikel ${art.title}`}
                title="Hapus"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
