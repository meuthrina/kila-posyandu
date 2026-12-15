"use client";

import { useEffect, useMemo, useState } from "react";
import { BookOpen, Search, X } from "lucide-react";
import { useKila } from "@/context/KilaContext";
import type { LiteracyArticle } from "@/data/mockKila";

export default function LiterasiPage() {
  const { articles } = useKila();
  const [selectedCat, setSelectedCat] = useState<string>("Semua");
  const [query, setQuery] = useState<string>("");
  const [readingArticleId, setReadingArticleId] = useState<string | null>(null);

  const publishedArticles = useMemo(
    () => articles.filter((a) => a.published),
    [articles]
  );

  const categories = useMemo(
    () => [
      "Semua",
      ...Array.from(new Set(publishedArticles.map((a) => a.category))),
    ],
    [publishedArticles]
  );

  const activeCategory = categories.includes(selectedCat)
    ? selectedCat
    : "Semua";

  const visibleArticles = useMemo(
    () =>
      publishedArticles.filter((a) => {
        const matchCat =
          activeCategory === "Semua" || a.category === activeCategory;
        const q = query.trim().toLowerCase();
        const matchQuery =
          !q ||
          a.title.toLowerCase().includes(q) ||
          a.summary.toLowerCase().includes(q);
        return matchCat && matchQuery;
      }),
    [publishedArticles, activeCategory, query]
  );

  const readingArticle: LiteracyArticle | null =
    publishedArticles.find((a) => a.id === readingArticleId) ?? null;

  useEffect(() => {
    if (!readingArticleId) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setReadingArticleId(null);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [readingArticleId]);

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
          Berita &amp; Edukasi Kesehatan
        </p>
        <h1 className="kila-display text-3xl sm:text-5xl font-extrabold text-[#24151C]">
          Literasi Ibu &amp; Anak
        </h1>
        <p className="text-sm sm:text-base text-[#543D48] max-w-2xl">
          Artikel edukasi gizi 1000 HPK, pencegahan stunting berbasis pangan
          lokal Kota Cilegon, dan kabar Posyandu.
        </p>
      </section>

      {/* Filter Category Pills + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCat(cat)}
              className={`px-4 py-2 rounded-full text-xs font-bold ${
                activeCategory === cat
                  ? "neu-btn-primary text-white"
                  : "neu-btn text-[#543D48]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari artikel..."
            aria-label="Cari artikel literasi"
            className="w-full neu-inset rounded-full px-4 py-2.5 pr-9 text-xs font-semibold outline-none"
          />
          <Search className="w-3.5 h-3.5 text-[#6B535E] absolute right-3.5 top-1/2 -translate-y-1/2" />
        </div>
      </div>

      {/* Article Cards */}
      {visibleArticles.length === 0 ? (
        <div className="neu-surface-sm rounded-3xl p-6 text-xs text-[#543D48]">
          Tidak ada artikel yang cocok dengan filter atau kata kunci pencarian.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {visibleArticles.map((art) => (
            <button
              key={art.id}
              type="button"
              onClick={() => setReadingArticleId(art.id)}
              className="text-left neu-surface rounded-[28px] p-6 sm:p-7 flex flex-col justify-between gap-4 hover:-translate-y-0.5 transition-transform"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-bold text-[#B53D65]">
                  <span>{art.category}</span>
                  <span className="text-[#6B535E]">
                    {art.date} • {art.readTime}
                  </span>
                </div>
                <h2 className="kila-heading text-xl font-extrabold text-[#24151C]">
                  {art.title}
                </h2>
                <p className="text-xs sm:text-sm text-[#543D48] leading-relaxed">
                  {art.summary}
                </p>
              </div>
              <span className="text-xs font-bold text-[#B53D65] inline-flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                Baca Artikel Lengkap →
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Article Reader Modal */}
      {readingArticle && (
        <div
          className="fixed inset-0 z-50 bg-[#24151C]/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setReadingArticleId(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-article-title"
            className="neu-surface rounded-[28px] max-w-xl w-full p-6 sm:p-8 space-y-4 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#B53D65]">
                  {readingArticle.category} • {readingArticle.date} •{" "}
                  {readingArticle.readTime}
                </span>
                <h3
                  id="modal-article-title"
                  className="kila-heading text-2xl font-extrabold text-[#24151C] mt-1"
                >
                  {readingArticle.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReadingArticleId(null)}
                aria-label="Tutup dialog artikel"
                className="neu-btn p-2 rounded-full shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-[#543D48] leading-relaxed">
              {readingArticle.content.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setReadingArticleId(null)}
                className="neu-btn-primary px-5 py-2.5 rounded-full text-xs font-bold text-white"
              >
                Tutup Artikel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
