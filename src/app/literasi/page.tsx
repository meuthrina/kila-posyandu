/**
 * Halaman Literasi Kesehatan 1000 HPK (`/literasi`) terhubung ke `GET /api/public/articles`
 * dan `GET /api/public/articles/[slug]`.
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2B) & docs/context/audit-etika-AI.md (R5 sumber rujukan resmi).
 */

"use client";

import { useEffect, useMemo, useState } from "react";
import { BookOpen, Search, X } from "lucide-react";

// Struktur artikel literasi publik dari API
interface PublicArticleItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  content: string;
  referenceSource: string | null;
  publishedAt: string | null;
}

// Memformat tanggal publikasi ISO ke tampilan lokal Indonesia
function formatArticleDate(iso: string | null): string {
  if (!iso) return "Terbaru";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// Komponen halaman Literasi dengan filter kategori, pencarian, dan modal pembaca detail via slug API
export default function LiterasiPage() {
  // State daftar artikel terpublikasi, loading, dan error
  const [articles, setArticles] = useState<PublicArticleItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>("");

  // State filter kategori & kata kunci pencarian
  const [selectedCat, setSelectedCat] = useState<string>("Semua");
  const [query, setQuery] = useState<string>("");

  // State artikel yang sedang dibaca pada modal (diambil detailnya lewat /api/public/articles/[slug])
  const [readingSlug, setReadingSlug] = useState<string | null>(null);
  const [readingDetail, setReadingDetail] = useState<PublicArticleItem | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState<boolean>(false);

  // Memuat seluruh artikel terpublikasi dari GET /api/public/articles
  useEffect(() => {
    let cancelled = false;
    const loadArticles = async () => {
      setIsLoading(true);
      setErrorMsg("");
      try {
        const res = await fetch("/api/public/articles");
        if (!res.ok) throw new Error("Gagal memuat artikel literasi.");
        const json = (await res.json()) as { data?: PublicArticleItem[] };
        if (!cancelled) {
          setArticles(json.data ?? []);
        }
      } catch {
        if (!cancelled) {
          setErrorMsg("Gagal memuat artikel literasi. Silakan coba muat ulang.");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadArticles();
    return () => {
      cancelled = true;
    };
  }, []);

  // Memuat detail artikel lengkap lewat GET /api/public/articles/[slug] saat modal dibuka
  useEffect(() => {
    if (!readingSlug) return;

    let cancelled = false;
    const loadDetail = async () => {
      setIsLoadingDetail(true);
      try {
        const res = await fetch(
          `/api/public/articles/${encodeURIComponent(readingSlug)}`
        );
        if (!res.ok) throw new Error("Artikel tidak ditemukan.");
        const json = (await res.json()) as { data?: PublicArticleItem };
        if (!cancelled && json.data) {
          setReadingDetail(json.data);
        }
      } catch {
        // Fallback ke item yang sudah ada di daftar lokal bila request detail gagal
        if (!cancelled) {
          const fallback = articles.find((a) => a.slug === readingSlug) ?? null;
          setReadingDetail(fallback);
        }
      } finally {
        if (!cancelled) {
          setIsLoadingDetail(false);
        }
      }
    };

    void loadDetail();
    return () => {
      cancelled = true;
    };
  }, [readingSlug, articles]);

  // Detail artikel aktif yang selalu cocok dengan slug yang sedang dibuka
  const activeReadingDetail =
    readingSlug && readingDetail?.slug === readingSlug ? readingDetail : null;

  // Menutup modal pembaca saat menekan tombol Escape
  useEffect(() => {
    if (!readingSlug) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setReadingSlug(null);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [readingSlug]);

  // Daftar kategori unik dari artikel terpublikasi
  const categories = useMemo(
    () => ["Semua", ...Array.from(new Set(articles.map((a) => a.category)))],
    [articles]
  );

  // Kategori aktif yang selalu valid
  const activeCategory = categories.includes(selectedCat)
    ? selectedCat
    : "Semua";

  // Daftar artikel yang cocok dengan filter kategori & pencarian
  const visibleArticles = useMemo(
    () =>
      articles.filter((a) => {
        const matchCat =
          activeCategory === "Semua" || a.category === activeCategory;
        const q = query.trim().toLowerCase();
        const matchQuery =
          !q ||
          a.title.toLowerCase().includes(q) ||
          a.excerpt.toLowerCase().includes(q);
        return matchCat && matchQuery;
      }),
    [articles, activeCategory, query]
  );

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
          lokal, dan kabar Posyandu.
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
      {errorMsg ? (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-[#FCE8EE] text-[#A8244B] text-xs font-semibold"
        >
          {errorMsg}
        </div>
      ) : isLoading ? (
        <div className="neu-surface-sm rounded-3xl p-6 text-xs text-[#6B535E]">
          Memuat artikel literasi...
        </div>
      ) : visibleArticles.length === 0 ? (
        <div className="neu-surface-sm rounded-3xl p-6 text-xs text-[#543D48]">
          Tidak ada artikel yang cocok dengan filter atau kata kunci pencarian.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {visibleArticles.map((art) => (
            <button
              key={art.id}
              type="button"
              onClick={() => setReadingSlug(art.slug)}
              className="text-left neu-surface rounded-[28px] p-6 sm:p-7 flex flex-col justify-between gap-4 hover:-translate-y-0.5 transition-transform"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-bold text-[#B53D65]">
                  <span>{art.category}</span>
                  <span className="text-[#6B535E]">
                    {formatArticleDate(art.publishedAt)}
                  </span>
                </div>
                <h2 className="kila-heading text-xl font-extrabold text-[#24151C]">
                  {art.title}
                </h2>
                <p className="text-xs sm:text-sm text-[#543D48] leading-relaxed">
                  {art.excerpt}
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
      {readingSlug && (
        <div
          className="fixed inset-0 z-50 bg-[#24151C]/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setReadingSlug(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-article-title"
            className="neu-surface rounded-[28px] max-w-xl w-full p-6 sm:p-8 space-y-4 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {isLoadingDetail || !activeReadingDetail ? (
              <p className="text-xs text-[#6B535E]">Memuat isi artikel...</p>
            ) : (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#B53D65]">
                      {activeReadingDetail.category} •{" "}
                      {formatArticleDate(activeReadingDetail.publishedAt)}
                    </span>
                    <h3
                      id="modal-article-title"
                      className="kila-heading text-2xl font-extrabold text-[#24151C] mt-1"
                    >
                      {activeReadingDetail.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReadingSlug(null)}
                    aria-label="Tutup dialog artikel"
                    className="neu-btn p-2 rounded-full shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-3 text-sm text-[#543D48] leading-relaxed">
                  {activeReadingDetail.content
                    .split(/\n+/)
                    .filter((p) => p.trim().length > 0)
                    .map((para, idx) => (
                      <p key={idx}>{para}</p>
                    ))}
                </div>

                {activeReadingDetail.referenceSource && (
                  <p className="text-[11px] font-semibold text-[#6B535E] pt-2 border-t border-[#E5D2DA]">
                    Sumber Rujukan: {activeReadingDetail.referenceSource}
                  </p>
                )}

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setReadingSlug(null)}
                    className="neu-btn-primary px-5 py-2.5 rounded-full text-xs font-bold text-white"
                  >
                    Tutup Artikel
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
