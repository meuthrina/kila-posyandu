/**
 * Halaman CMS Kelola Artikel Literasi khusus Admin (`/admin/literasi`) terhubung ke
 * `GET/POST /api/admin/articles` dan `PATCH/DELETE /api/admin/articles/[id]`.
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2D) & docs/context/audit-etika-AI.md (R5 sumber rujukan resmi).
 */

"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import StatusBadge from "@/components/StatusBadge";

// Struktur artikel CMS Admin
interface AdminArticleRow {
  id: string;
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  referenceSource: string | null;
  isPublished: boolean;
  updatedAt: string;
}

// Komponen halaman CMS Artikel Literasi Kesehatan
export default function AdminLiterasiPage() {
  const [articles, setArticles] = useState<AdminArticleRow[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // State form buat artikel baru
  const [title, setTitle] = useState<string>("");
  const [category, setCategory] = useState<string>("Nutrisi 1000 HPK");
  const [excerpt, setExcerpt] = useState<string>("");
  const [content, setContent] = useState<string>("");
  const [referenceSource, setReferenceSource] = useState<string>("Kemenkes RI / WHO");
  const [isPublished, setIsPublished] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Memuat seluruh artikel dari GET /api/admin/articles
  const loadArticles = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/articles");
      if (!res.ok) throw new Error("Gagal memuat artikel.");
      const json = (await res.json()) as { data?: AdminArticleRow[] };
      setArticles(json.data ?? []);
    } catch {
      setFeedback({ type: "error", text: "Gagal memuat daftar artikel." });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadArticles();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadArticles]);

  // Membuat artikel literasi baru lewat POST /api/admin/articles
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/articles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          category: category.trim(),
          excerpt: excerpt.trim(),
          content: content.trim(),
          referenceSource: referenceSource.trim() || null,
          isPublished,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: "error", text: json.error ?? "Gagal menyimpan artikel." });
        return;
      }
      setTitle("");
      setExcerpt("");
      setContent("");
      setFeedback({ type: "success", text: "Artikel literasi baru berhasil disimpan." });
      await loadArticles();
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle status publikasi artikel lewat PATCH /api/admin/articles/[id]
  const handleTogglePublish = async (art: AdminArticleRow) => {
    const res = await fetch(`/api/admin/articles/${encodeURIComponent(art.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublished: !art.isPublished }),
    });
    if (res.ok) {
      setFeedback({ type: "success", text: "Status publikasi artikel diperbarui." });
      await loadArticles();
    }
  };

  // Menghapus artikel lewat DELETE /api/admin/articles/[id]
  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/admin/articles/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setFeedback({ type: "success", text: "Artikel berhasil dihapus." });
      await loadArticles();
    }
  };

  return (
    <div className="space-y-6">
      <section>
        <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
          CMS Edukasi • Administrator
        </p>
        <h1 className="kila-display text-3xl font-extrabold text-[#24151C] mt-1">
          Kelola Artikel Literasi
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Judul artikel edukasi"
            className="md:col-span-2 neu-inset rounded-2xl px-4 py-2.5 text-xs font-semibold outline-none"
            required
          />
          <input
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Kategori"
            className="neu-inset rounded-2xl px-4 py-2.5 text-xs font-semibold outline-none"
            required
          />
        </div>
        <input
          type="text"
          value={excerpt}
          onChange={(e) => setExcerpt(e.target.value)}
          placeholder="Ringkasan singkat artikel (min. 10 karakter)"
          className="w-full neu-inset rounded-2xl px-4 py-2.5 text-xs font-semibold outline-none"
          required
        />
        <textarea
          rows={4}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Isi artikel lengkap (min. 20 karakter)"
          className="w-full neu-inset rounded-2xl px-4 py-2.5 text-xs font-semibold outline-none"
          required
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            type="text"
            value={referenceSource}
            onChange={(e) => setReferenceSource(e.target.value)}
            placeholder="Sumber rujukan resmi (Kemenkes/WHO)"
            className="flex-1 min-w-[220px] neu-inset rounded-2xl px-4 py-2.5 text-xs font-semibold outline-none"
          />
          <label className="inline-flex items-center gap-2 text-xs font-bold text-[#24151C]">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="accent-[#B53D65]"
            />
            <span>Langsung Publikasikan</span>
          </label>
          <button
            type="submit"
            disabled={isSubmitting}
            className="neu-btn-primary px-5 py-2.5 rounded-full text-xs font-bold text-white inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            <Plus className="w-4 h-4" />
            <span>Simpan Artikel</span>
          </button>
        </div>
      </form>

      {isLoading ? (
        <div className="neu-surface-sm rounded-3xl p-6 text-xs text-[#6B535E]">
          Memuat daftar artikel...
        </div>
      ) : (
        <div className="space-y-3">
          {articles.map((art) => (
            <div
              key={art.id}
              className="neu-surface-sm rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-[#B53D65]">
                    {art.category}
                  </span>
                  <StatusBadge status={art.isPublished ? "Aktif" : "Nonaktif"} />
                </div>
                <h2 className="text-sm font-extrabold text-[#24151C]">
                  {art.title}
                </h2>
                <p className="text-xs text-[#543D48]">{art.excerpt}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleTogglePublish(art)}
                  className="neu-btn px-3.5 py-2 rounded-xl text-xs font-bold text-[#B53D65]"
                >
                  {art.isPublished ? "Sembunyikan" : "Publikasikan"}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(art.id)}
                  className="neu-btn p-2 rounded-xl text-[#A8244B]"
                  aria-label={`Hapus ${art.title}`}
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
