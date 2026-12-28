/**
 * Halaman Beranda publik (`/`) terhubung langsung ke REST API publik KILA.
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2B) & docs/context/proposal-kila.md (Portal Publik).
 */

"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  BookOpen,
  Calendar as CalendarIcon,
  ChevronRight,
  MapPin,
  Sparkles,
  Syringe,
} from "lucide-react";
import StatusBadge from "@/components/StatusBadge";

// Tiga pilar layanan cepat yang ditampilkan pada halaman Beranda
const QUICK_PILLARS = [
  {
    title: "KMS Digital Tanpa Akun",
    desc: "Orang tua cukup memasukkan Nomor Telepon terdaftar dan 6 digit Kode OTP untuk melihat kurva pertumbuhan WHO.",
    action: "Buka Cek KMS",
    target: "/cek-kms",
    icon: BarChart3,
  },
  {
    title: "Transparansi Stok Vaksin",
    desc: "Cek ketersediaan dosis Polio, BCG, Campak/MR, DPT-HB-Hib, dan Vitamin A sebelum datang ke balai Posyandu.",
    action: "Cek Jadwal & Stok",
    target: "/jadwal",
    icon: Syringe,
  },
  {
    title: "Literasi Gizi 1000 HPK",
    desc: "Panduan MPASI berbasis pangan lokal Kota Cilegon dan edukasi pencegahan stunting yang dikurasi Puskesmas.",
    action: "Baca Artikel",
    target: "/literasi",
    icon: BookOpen,
  },
] as const;

// Tipe ringkas Posyandu dari /api/public/posyandu
interface PublicPosyandu {
  id: string;
  name: string;
  kelurahan: string;
  city: string;
}

// Tipe ringkas jadwal dari /api/public/schedules
interface PublicSchedule {
  id: string;
  posyanduId: string;
  title: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  location: string;
  notes: string | null;
  status: string;
  posyandu: {
    name: string;
    kelurahan: string;
  };
}

// Tipe ringkas stok dari /api/public/stocks
interface PublicStock {
  id: string;
  posyanduId: string;
  quantity: number;
  status: string;
  masterStock: {
    id: string;
    name: string;
    unit: string;
    minAgeMonths: number | null;
  };
}

// Tipe ringkas artikel dari /api/public/articles
interface PublicArticle {
  id: string;
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  publishedAt: string | null;
}

// Memformat tanggal ISO menjadi format ringkas Indonesia (contoh: 05 Des 2026)
function formatShortIdDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// Memetakan status enum database ke label badge UI
function mapScheduleStatusLabel(status: string): string {
  if (status === "SELESAI") return "Selesai";
  if (status === "DIBATALKAN") return "Dibatalkan";
  return "Terjadwal";
}

// Komponen halaman Beranda publik dengan pengambilan data live dari API publik
export default function BerandaPage() {
  // State data publik dari 4 endpoint paralel
  const [posyanduList, setPosyanduList] = useState<PublicPosyandu[]>([]);
  const [schedules, setSchedules] = useState<PublicSchedule[]>([]);
  const [stocks, setStocks] = useState<PublicStock[]>([]);
  const [articles, setArticles] = useState<PublicArticle[]>([]);
  // State loading & error
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>("");

  // Mengambil data publik secara paralel saat halaman dimuat
  useEffect(() => {
    let cancelled = false;
    const loadHomeData = async () => {
      setIsLoading(true);
      setErrorMsg("");
      try {
        const [posRes, schRes, stkRes, artRes] = await Promise.all([
          fetch("/api/public/posyandu"),
          fetch("/api/public/schedules"),
          fetch("/api/public/stocks"),
          fetch("/api/public/articles"),
        ]);

        if (!posRes.ok || !schRes.ok || !stkRes.ok || !artRes.ok) {
          throw new Error("Sebagian data publik gagal dimuat.");
        }

        const [posJson, schJson, stkJson, artJson] = (await Promise.all([
          posRes.json(),
          schRes.json(),
          stkRes.json(),
          artRes.json(),
        ])) as [
          { data?: PublicPosyandu[] },
          { data?: PublicSchedule[] },
          { data?: PublicStock[] },
          { data?: PublicArticle[] },
        ];

        if (!cancelled) {
          setPosyanduList(posJson.data ?? []);
          setSchedules(schJson.data ?? []);
          setStocks(stkJson.data ?? []);
          setArticles(artJson.data ?? []);
        }
      } catch {
        if (!cancelled) {
          setErrorMsg("Gagal memuat data live Posyandu. Silakan muat ulang halaman.");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadHomeData();
    return () => {
      cancelled = true;
    };
  }, []);

  // Jadwal terdekat yang aktif
  const nextSchedule = schedules[0] ?? null;

  // Ringkasan agregat 4 jenis stok utama lintas Posyandu
  const stockSummary = useMemo(() => {
    const grouped = new Map<
      string,
      {
        id: string;
        name: string;
        unit: string;
        minAgeMonths: number | null;
        totalCount: number;
        posCount: number;
      }
    >();

    for (const s of stocks) {
      const m = s.masterStock;
      const existing = grouped.get(m.id);
      if (existing) {
        existing.totalCount += s.quantity;
        if (s.quantity > 0) existing.posCount += 1;
      } else {
        grouped.set(m.id, {
          id: m.id,
          name: m.name,
          unit: m.unit,
          minAgeMonths: m.minAgeMonths,
          totalCount: s.quantity,
          posCount: s.quantity > 0 ? 1 : 0,
        });
      }
    }

    return Array.from(grouped.values())
      .slice(0, 4)
      .map((item) => ({
        ...item,
        status:
          item.totalCount === 0
            ? "Habis"
            : item.totalCount <= 15
              ? "Terbatas"
              : "Tersedia",
      }));
  }, [stocks]);

  return (
    <div className="space-y-12">
      {errorMsg && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-[#FCE8EE] text-[#A8244B] text-xs font-semibold"
        >
          {errorMsg}
        </div>
      )}

      {/* Framer Minimalist Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pt-2">
        <div className="lg:col-span-7 space-y-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F2DCE4] text-[#9E2B52] text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            <span className="tabular-nums">
              {isLoading
                ? "Platform Posyandu Digital • Memuat jangkauan..."
                : `Platform Posyandu Digital • ${posyanduList.length} Posyandu Aktif`}
            </span>
          </div>

          <h1 className="kila-display text-4xl sm:text-5xl lg:text-[54px] font-extrabold text-[#24151C]">
            Jaga tumbuh kembang si kecil, tanpa antrean berulang.
          </h1>

          <p className="text-base sm:text-lg text-[#543D48] max-w-xl leading-relaxed">
            KILA menghubungkan orang tua, kader Posyandu, dan Puskesmas dalam
            satu alur pencatatan cepat, transparansi stok imunisasi, serta KMS
            Digital berbasis OTP.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/cek-kms"
              className="neu-btn-primary px-6 py-3.5 rounded-full text-sm font-bold text-white inline-flex items-center gap-2"
            >
              <span>Cek KMS Digital Anak</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
            <Link
              href="/jadwal"
              className="neu-btn px-6 py-3.5 rounded-full text-sm font-bold text-[#24151C] inline-flex items-center gap-2"
            >
              <CalendarIcon className="w-4 h-4 text-[#B53D65]" />
              <span>Jadwal &amp; Stok Posyandu</span>
            </Link>
          </div>
        </div>

        {/* Floating Bento Card: Jadwal Terdekat */}
        <div className="lg:col-span-5">
          <div className="neu-surface rounded-[28px] p-6 sm:p-7 space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#B53D65] flex items-center gap-1.5">
                <CalendarIcon className="w-4 h-4" />
                Agenda Terdekat
              </span>
              <StatusBadge
                status={
                  nextSchedule
                    ? mapScheduleStatusLabel(nextSchedule.status)
                    : "Terjadwal"
                }
              />
            </div>

            {isLoading ? (
              <p className="text-xs text-[#6B535E]">Memuat agenda terdekat...</p>
            ) : nextSchedule ? (
              <>
                <div>
                  <p className="text-[11px] font-bold text-[#6B535E] mb-1">
                    {nextSchedule.posyandu.name} • Kel.{" "}
                    {nextSchedule.posyandu.kelurahan}
                  </p>
                  <p className="kila-heading text-2xl font-extrabold text-[#24151C]">
                    {nextSchedule.title}
                  </p>
                  <p className="text-sm font-bold text-[#B53D65] mt-1 tabular-nums">
                    {formatShortIdDate(nextSchedule.eventDate)} •{" "}
                    {nextSchedule.startTime}–{nextSchedule.endTime} WIB
                  </p>
                </div>

                <div className="neu-inset rounded-2xl p-4 space-y-1">
                  <p className="text-xs font-bold text-[#24151C] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#B53D65] shrink-0" />
                    {nextSchedule.location}
                  </p>
                  {nextSchedule.notes && (
                    <p className="text-xs text-[#543D48] pl-5">
                      {nextSchedule.notes}
                    </p>
                  )}
                </div>
              </>
            ) : (
              <p className="text-xs text-[#543D48]">
                Belum ada jadwal kegiatan terdekat yang diterbitkan.
              </p>
            )}

            <Link
              href="/jadwal"
              className="block w-full text-center neu-btn py-3 rounded-2xl text-xs font-bold text-[#B53D65]"
            >
              Lihat Semua Jadwal Posyandu →
            </Link>
          </div>
        </div>
      </section>

      {/* 3 Pilar Layanan Cepat */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {QUICK_PILLARS.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="neu-surface-sm rounded-3xl p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-2xl bg-[#F2DCE4] text-[#B53D65] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="kila-heading text-lg font-extrabold text-[#24151C]">
                  {card.title}
                </h2>
                <p className="text-xs text-[#543D48] leading-relaxed">
                  {card.desc}
                </p>
              </div>
              <Link
                href={card.target}
                className="text-left text-xs font-bold text-[#B53D65] hover:underline"
              >
                {card.action} →
              </Link>
            </div>
          );
        })}
      </section>

      {/* Ringkasan Stok Imunisasi & Vitamin Live */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
              Pantauan Ketersediaan Live
            </p>
            <h2 className="kila-heading text-2xl font-extrabold text-[#24151C]">
              Ringkasan Stok Vaksin &amp; Suplemen
            </h2>
          </div>
          <Link
            href="/jadwal"
            className="neu-btn px-4 py-2 rounded-full text-xs font-bold text-[#24151C]"
          >
            Rincian Stok per Posyandu →
          </Link>
        </div>

        {isLoading ? (
          <div className="neu-surface-sm rounded-3xl p-6 text-xs text-[#6B535E]">
            Memuat ringkasan ketersediaan stok...
          </div>
        ) : stockSummary.length === 0 ? (
          <div className="neu-surface-sm rounded-3xl p-6 text-xs text-[#543D48]">
            Belum ada data stok vaksin atau suplemen yang tercatat.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {stockSummary.map((item) => (
              <div
                key={item.id}
                className="neu-surface-sm rounded-3xl p-5 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-extrabold text-[#24151C]">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-[#6B535E] mt-0.5">
                      {item.minAgeMonths !== null
                        ? `Sasaran: ≥ ${item.minAgeMonths} bulan`
                        : "Sasaran: Balita Posyandu"}
                    </p>
                  </div>
                  <StatusBadge status={item.status} />
                </div>

                <div className="pt-2 border-t border-[#E6D4DC] flex items-baseline justify-between">
                  <span className="text-[11px] text-[#6B535E] tabular-nums">
                    Tersedia di {item.posCount} Posyandu
                  </span>
                  <span className="text-lg font-extrabold text-[#24151C] tabular-nums">
                    {item.totalCount}{" "}
                    <span className="text-xs font-semibold text-[#6B535E]">
                      {item.unit}
                    </span>
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Cuplikan Literasi Terbaru */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
              Edukasi Terkini
            </p>
            <h2 className="kila-heading text-2xl font-extrabold text-[#24151C]">
              Literasi Ibu &amp; Anak
            </h2>
          </div>
          <Link
            href="/literasi"
            className="neu-btn px-4 py-2 rounded-full text-xs font-bold text-[#24151C]"
          >
            Semua Artikel →
          </Link>
        </div>

        {isLoading ? (
          <div className="neu-surface-sm rounded-3xl p-6 text-xs text-[#6B535E]">
            Memuat artikel literasi terbaru...
          </div>
        ) : articles.length === 0 ? (
          <div className="neu-surface-sm rounded-3xl p-6 text-xs text-[#543D48]">
            Belum ada artikel literasi yang diterbitkan.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {articles.slice(0, 2).map((a) => (
              <Link
                key={a.id}
                href="/literasi"
                className="neu-surface-sm rounded-3xl p-5 space-y-2 block hover:-translate-y-0.5 transition-transform"
              >
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-[#B53D65]">{a.category}</span>
                  <span className="text-[#6B535E]">
                    {formatShortIdDate(a.publishedAt)}
                  </span>
                </div>
                <h3 className="kila-heading text-base font-extrabold text-[#24151C]">
                  {a.title}
                </h3>
                <p className="text-xs text-[#543D48] line-clamp-2">
                  {a.excerpt}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
