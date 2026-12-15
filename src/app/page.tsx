"use client";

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
import { useKila } from "@/context/KilaContext";
import StatusBadge from "@/components/StatusBadge";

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

export default function BerandaPage() {
  const {
    posyanduList,
    schedules,
    articles,
    posyanduStocks,
    masterStockCatalog,
  } = useKila();

  const sortedSchedules = [...schedules].sort((a, b) =>
    a.dateISO.localeCompare(b.dateISO)
  );
  const nextSchedule = sortedSchedules[0];
  const nextPosyandu = posyanduList.find(
    (p) => p.id === nextSchedule?.posyanduId
  );
  const publishedArticles = articles.filter((a) => a.published);

  // Ringkasan agregat stok vaksin & vitamin lintas Posyandu Kota Cilegon
  const stockSummary = masterStockCatalog.slice(0, 4).map((master) => {
    const matching = posyanduStocks.filter((s) => s.masterId === master.id);
    const totalCount = matching.reduce((acc, item) => acc + item.count, 0);
    const posCount = matching.filter((s) => s.count > 0).length;
    const status =
      totalCount === 0 ? "Habis" : totalCount <= 15 ? "Terbatas" : "Tersedia";
    return {
      id: master.id,
      name: master.name,
      unit: master.unit,
      targetAge: master.targetAge,
      totalCount,
      posCount,
      status,
    };
  });

  return (
    <div className="space-y-12">
      {/* Framer Minimalist Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pt-2">
        <div className="lg:col-span-7 space-y-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F2DCE4] text-[#9E2B52] text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            <span className="tabular-nums">
              Platform Posyandu Digital • {posyanduList.length} Posyandu Aktif di
              Kota Cilegon
            </span>
          </div>

          <h1 className="kila-display text-4xl sm:text-5xl lg:text-[54px] font-extrabold text-[#24151C]">
            Jaga tumbuh kembang si kecil, tanpa antrean berulang.
          </h1>

          <p className="text-base sm:text-lg text-[#543D48] max-w-xl leading-relaxed">
            KILA menghubungkan orang tua, kader Posyandu, dan Puskesmas Kota
            Cilegon dalam satu alur pencatatan cepat, transparansi stok
            imunisasi, serta KMS Digital berbasis OTP.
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
              <StatusBadge status={nextSchedule?.status ?? "Terjadwal"} />
            </div>

            {nextSchedule ? (
              <>
                <div>
                  {nextPosyandu && (
                    <p className="text-[11px] font-bold text-[#6B535E] mb-1">
                      {nextPosyandu.name} • {nextPosyandu.kelurahan}
                    </p>
                  )}
                  <p className="kila-heading text-2xl font-extrabold text-[#24151C]">
                    {nextSchedule.title}
                  </p>
                  <p className="text-sm font-bold text-[#B53D65] mt-1 tabular-nums">
                    {nextSchedule.dateISO} • {nextSchedule.timeRange}
                  </p>
                </div>

                <div className="neu-inset rounded-2xl p-4 space-y-1">
                  <p className="text-xs font-bold text-[#24151C] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#B53D65] shrink-0" />
                    {nextSchedule.location}
                  </p>
                  <p className="text-xs text-[#543D48] pl-5">
                    {nextSchedule.focusService}
                  </p>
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
                    Sasaran: {item.targetAge}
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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {publishedArticles.slice(0, 2).map((a) => (
            <Link
              key={a.id}
              href="/literasi"
              className="neu-surface-sm rounded-3xl p-5 space-y-2 block hover:-translate-y-0.5 transition-transform"
            >
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-[#B53D65]">{a.category}</span>
                <span className="text-[#6B535E]">
                  {a.date} • {a.readTime}
                </span>
              </div>
              <h3 className="kila-heading text-base font-extrabold text-[#24151C]">
                {a.title}
              </h3>
              <p className="text-xs text-[#543D48] line-clamp-2">{a.summary}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
