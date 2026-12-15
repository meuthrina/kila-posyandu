"use client";

import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import { useKila } from "@/context/KilaContext";
import type { PosyanduScheduleItem } from "@/data/mockKila";
import StatusBadge from "@/components/StatusBadge";

const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

const DAY_HEADERS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"] as const;

interface CalendarDayCell {
  day: number;
  iso: string;
  events: PosyanduScheduleItem[];
}

export default function KaderKelolaJadwalPage() {
  const { currentUser, schedules, addSchedule, deleteSchedule } = useKila();

  const posyanduId = currentUser?.posyanduId ?? "pos-melati-04";
  const posyanduName = currentUser?.posyanduName ?? "Posyandu Melati RW 04";

  const mySchedules = useMemo(
    () =>
      schedules
        .filter((s) => s.posyanduId === posyanduId)
        .sort((a, b) => a.dateISO.localeCompare(b.dateISO)),
    [schedules, posyanduId]
  );

  // State Kalender Bulanan (Desember 2026)
  const [viewYear, setViewYear] = useState<number>(2026);
  const [viewMonth, setViewMonth] = useState<number>(11); // 0-indexed: 11 = Desember
  const [selectedDateISO, setSelectedDateISO] = useState<string>("2026-12-05");

  // Form Tambah / Set Jadwal Baru
  const [title, setTitle] = useState<string>("");
  const [timeRange, setTimeRange] = useState<string>("08.00–11.00 WIB");
  const [location, setLocation] = useState<string>(
    `Balai Warga • ${posyanduName}`
  );
  const [focusService, setFocusService] = useState<string>(
    "Penimbangan BB/TB & Imunisasi Rutin"
  );
  const [note, setNote] = useState<string>(
    "Wajib membawa Buku KIA. Prioritas antrean usia termuda."
  );

  const calendarDays = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<CalendarDayCell | null> = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(viewMonth + 1).padStart(2, "0");
      const dd = String(d).padStart(2, "0");
      const iso = `${viewYear}-${mm}-${dd}`;
      const dayEvents = mySchedules.filter((s) => s.dateISO === iso);
      cells.push({ day: d, iso, events: dayEvents });
    }
    return cells;
  }, [viewYear, viewMonth, mySchedules]);

  const handleAddSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addSchedule({
      posyanduId,
      dateISO: selectedDateISO,
      title: title.trim(),
      timeRange,
      location,
      focusService,
      note,
      status: "Terjadwal",
    });
    setTitle("");
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
          Menu Kader • {posyanduName}
        </p>
        <h1 className="kila-display text-3xl sm:text-4xl font-extrabold text-[#24151C] mt-1">
          Kelola Jadwal Posyandu
        </h1>
        <p className="text-sm text-[#543D48] mt-1">
          Klik tanggal pada kalender untuk menetapkan kegiatan baru, atau pantau
          alur timeline kegiatan Posyandu.
        </p>
      </div>

      {/* Top Grid: Kalender Bulanan Interaktif (7 cols) + Form Set Jadwal (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 neu-surface rounded-[28px] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="kila-heading text-lg font-extrabold text-[#24151C] tabular-nums">
              Kalender {MONTH_NAMES[viewMonth]} {viewYear}
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (viewMonth === 0) {
                    setViewMonth(11);
                    setViewYear((y) => y - 1);
                  } else {
                    setViewMonth((m) => m - 1);
                  }
                }}
                className="neu-btn p-2 rounded-xl"
                aria-label="Bulan sebelumnya"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (viewMonth === 11) {
                    setViewMonth(0);
                    setViewYear((y) => y + 1);
                  } else {
                    setViewMonth((m) => m + 1);
                  }
                }}
                className="neu-btn p-2 rounded-xl"
                aria-label="Bulan berikutnya"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold text-[#6B535E]">
            {DAY_HEADERS.map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarDays.map((cell, idx) => {
              if (!cell) return <div key={`empty-${idx}`} className="h-14" />;
              const isSelected = cell.iso === selectedDateISO;
              const hasEvents = cell.events.length > 0;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => setSelectedDateISO(cell.iso)}
                  className={`h-14 rounded-2xl p-1.5 flex flex-col items-center justify-between transition-all text-xs font-bold tabular-nums ${
                    isSelected
                      ? "neu-btn-primary text-white"
                      : hasEvents
                        ? "bg-[#F2DCE4] text-[#9E2B52] border border-[#E6B8C8]"
                        : "neu-inset text-[#24151C] hover:bg-[#E7D5DC]"
                  }`}
                >
                  <span>{cell.day}</span>
                  {hasEvents && (
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isSelected ? "bg-white" : "bg-[#B53D65]"
                      }`}
                      title={cell.events.map((ev) => ev.title).join(", ")}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <p className="text-[11px] text-[#6B535E]">
            Tanggal terpilih:{" "}
            <strong className="text-[#B53D65] tabular-nums">
              {selectedDateISO}
            </strong>{" "}
            • Titik rose menandakan tanggal dengan kegiatan terjadwal.
          </p>
        </div>

        {/* Form Atur Jadwal Pada Tanggal Terpilih */}
        <div className="lg:col-span-5 neu-surface rounded-[28px] p-6 space-y-4">
          <h2 className="kila-heading text-lg font-extrabold text-[#24151C]">
            + Set Jadwal Kegiatan
          </h2>
          <form onSubmit={handleAddSchedule} className="space-y-3.5 text-xs">
            <div>
              <label className="block font-bold text-[#24151C] mb-1">
                Tanggal Kegiatan (Klik Kalender)
              </label>
              <input
                type="date"
                value={selectedDateISO}
                onChange={(e) => setSelectedDateISO(e.target.value)}
                className="w-full neu-inset rounded-2xl px-4 py-2.5 font-bold text-[#B53D65] outline-none tabular-nums"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-[#24151C] mb-1">
                Nama Kegiatan Posyandu
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Penimbangan Rutin & Vitamin A"
                className="w-full neu-inset rounded-2xl px-4 py-2.5 font-semibold outline-none"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-bold text-[#24151C] mb-1">
                  Waktu
                </label>
                <input
                  type="text"
                  value={timeRange}
                  onChange={(e) => setTimeRange(e.target.value)}
                  className="w-full neu-inset rounded-2xl px-3.5 py-2.5 font-semibold outline-none tabular-nums"
                />
              </div>
              <div>
                <label className="block font-bold text-[#24151C] mb-1">
                  Fokus Layanan
                </label>
                <input
                  type="text"
                  value={focusService}
                  onChange={(e) => setFocusService(e.target.value)}
                  className="w-full neu-inset rounded-2xl px-3.5 py-2.5 font-semibold outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-[#24151C] mb-1">
                Lokasi Balai
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full neu-inset rounded-2xl px-4 py-2.5 font-semibold outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-[#24151C] mb-1">
                Catatan Warga
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full neu-inset rounded-2xl px-4 py-2.5 font-semibold outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full neu-btn-primary py-3 rounded-2xl font-bold text-white"
            >
              Simpan &amp; Publikasikan Jadwal
            </button>
          </form>
        </div>
      </div>

      {/* Visualisasi Timeline Kegiatan Posyandu */}
      <section className="neu-surface rounded-[28px] p-6 sm:p-7 space-y-5">
        <h2 className="kila-heading text-lg font-extrabold text-[#24151C]">
          Timeline Alur Kegiatan ({posyanduName})
        </h2>

        {mySchedules.length === 0 ? (
          <p className="text-xs text-[#543D48]">
            Belum ada jadwal kegiatan tercatat untuk Posyandu ini.
          </p>
        ) : (
          <div className="relative pl-6 border-l-2 border-[#DF9FB5] space-y-6">
            {mySchedules.map((sch) => (
              <div key={sch.id} className="relative">
                <span className="w-3.5 h-3.5 rounded-full bg-[#B53D65] border-2 border-[#F9F0F3] absolute -left-[31px] top-1.5" />
                <div className="neu-surface-sm rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-extrabold text-[#B53D65] tabular-nums">
                        {sch.dateISO} • {sch.timeRange}
                      </span>
                      <StatusBadge status={sch.status} />
                    </div>
                    <h3 className="text-sm font-extrabold text-[#24151C]">
                      {sch.title}
                    </h3>
                    <p className="text-xs text-[#543D48]">
                      {sch.focusService} — {sch.location}
                    </p>
                    {sch.note && (
                      <p className="text-[11px] text-[#6B535E]">{sch.note}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteSchedule(sch.id)}
                    className="neu-btn p-2.5 rounded-xl text-[#A8244B] self-start sm:self-center"
                    aria-label={`Hapus jadwal ${sch.title}`}
                    title="Hapus jadwal"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
