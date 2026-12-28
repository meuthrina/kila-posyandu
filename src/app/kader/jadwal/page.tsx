/**
 * Halaman Kelola Jadwal Posyandu Kader (`/kader/jadwal`) terhubung ke
 * `GET/POST /api/kader/schedules` dan `PATCH/DELETE /api/kader/schedules/[id]`.
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2C).
 */

"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Calendar as CalendarIcon, CheckCircle2, Plus, Trash2 } from "lucide-react";
import StatusBadge from "@/components/StatusBadge";

// Struktur jadwal kegiatan dari REST API Kader
interface KaderSchedule {
  id: string;
  title: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  location: string;
  notes: string | null;
  status: "TERJADWAL" | "SELESAI" | "DIBATALKAN";
}

// Memetakan status jadwal ke label StatusBadge
function mapScheduleBadge(status: KaderSchedule["status"]): string {
  if (status === "SELESAI") return "Selesai";
  if (status === "DIBATALKAN") return "Dibatalkan";
  return "Terjadwal";
}

// Komponen halaman CRUD Jadwal Posyandu Kader
export default function KaderJadwalPage() {
  const [schedules, setSchedules] = useState<KaderSchedule[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // State form tambah jadwal baru
  const [title, setTitle] = useState<string>("");
  const [eventDate, setEventDate] = useState<string>("2027-01-05");
  const [startTime, setStartTime] = useState<string>("08:00");
  const [endTime, setEndTime] = useState<string>("11:00");
  const [location, setLocation] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Memuat daftar jadwal milik Posyandu Kader
  const loadSchedules = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/kader/schedules");
      if (!res.ok) throw new Error("Gagal memuat jadwal.");
      const json = (await res.json()) as { data?: KaderSchedule[] };
      setSchedules(json.data ?? []);
    } catch {
      setFeedback({ type: "error", text: "Gagal memuat daftar jadwal Posyandu." });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadSchedules();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadSchedules]);

  // Membuat jadwal kegiatan baru lewat POST /api/kader/schedules
  const handleCreateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/kader/schedules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          eventDate,
          startTime,
          endTime,
          location: location.trim(),
          notes: notes.trim() || null,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: "error", text: json.error ?? "Gagal menambah jadwal." });
        return;
      }
      setTitle("");
      setLocation("");
      setNotes("");
      setFeedback({ type: "success", text: "Jadwal kegiatan baru berhasil diterbitkan." });
      await loadSchedules();
    } catch {
      setFeedback({ type: "error", text: "Gangguan jaringan saat menambah jadwal." });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Mengubah status jadwal menjadi SELESAI lewat PATCH /api/kader/schedules/[id]
  const handleMarkDone = async (id: string) => {
    setFeedback(null);
    const res = await fetch(`/api/kader/schedules/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "SELESAI" }),
    });
    if (res.ok) {
      setFeedback({ type: "success", text: "Status jadwal diperbarui menjadi Selesai." });
      await loadSchedules();
    }
  };

  // Menghapus jadwal lewat DELETE /api/kader/schedules/[id]
  const handleDeleteSchedule = async (id: string) => {
    setFeedback(null);
    const res = await fetch(`/api/kader/schedules/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setFeedback({ type: "success", text: "Jadwal berhasil dihapus." });
      await loadSchedules();
    }
  };

  return (
    <div className="space-y-6">
      <section>
        <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
          Agenda Layanan • Panel Kader
        </p>
        <h1 className="kila-display text-3xl sm:text-4xl font-extrabold text-[#24151C] mt-1">
          Kelola Jadwal Posyandu
        </h1>
        <p className="text-xs sm:text-sm text-[#543D48] mt-1">
          Jadwal yang diterbitkan di sini otomatis tampil di halaman publik `/jadwal`.
        </p>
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

      {/* Form Tambah Jadwal */}
      <form
        onSubmit={handleCreateSchedule}
        className="neu-surface rounded-[28px] p-6 grid grid-cols-1 md:grid-cols-12 gap-4"
      >
        <div className="md:col-span-6">
          <label className="block text-xs font-bold mb-1.5">Judul Kegiatan</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Posyandu Rutin Januari"
            className="w-full neu-inset rounded-2xl px-4 py-2.5 text-xs font-semibold outline-none"
            required
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs font-bold mb-1.5">Tanggal</label>
          <input
            type="date"
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            className="w-full neu-inset rounded-2xl px-3 py-2.5 text-xs font-semibold outline-none"
            required
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs font-bold mb-1.5">Mulai</label>
          <input
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="w-full neu-inset rounded-2xl px-3 py-2.5 text-xs font-semibold outline-none"
            required
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs font-bold mb-1.5">Selesai</label>
          <input
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="w-full neu-inset rounded-2xl px-3 py-2.5 text-xs font-semibold outline-none"
            required
          />
        </div>
        <div className="md:col-span-5">
          <label className="block text-xs font-bold mb-1.5">Lokasi Balai</label>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Contoh: Balai Warga RW 04"
            className="w-full neu-inset rounded-2xl px-4 py-2.5 text-xs font-semibold outline-none"
            required
          />
        </div>
        <div className="md:col-span-5">
          <label className="block text-xs font-bold mb-1.5">Catatan (Opsional)</label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Contoh: Wajib membawa Buku KIA"
            className="w-full neu-inset rounded-2xl px-4 py-2.5 text-xs font-semibold outline-none"
          />
        </div>
        <div className="md:col-span-2 flex items-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full neu-btn-primary py-2.5 rounded-2xl text-xs font-bold text-white inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah</span>
          </button>
        </div>
      </form>

      {/* Daftar Timeline Jadwal */}
      {isLoading ? (
        <div className="neu-surface-sm rounded-3xl p-6 text-xs text-[#6B535E]">
          Memuat jadwal Posyandu...
        </div>
      ) : schedules.length === 0 ? (
        <div className="neu-surface-sm rounded-3xl p-6 text-xs text-[#543D48]">
          Belum ada jadwal kegiatan tercatat.
        </div>
      ) : (
        <div className="space-y-3">
          {schedules.map((sch) => (
            <div
              key={sch.id}
              className="neu-surface-sm rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold text-[#B53D65] tabular-nums">
                  <CalendarIcon className="w-3.5 h-3.5" />
                  <span>
                    {sch.eventDate.slice(0, 10)} • {sch.startTime}–{sch.endTime} WIB
                  </span>
                  <StatusBadge status={mapScheduleBadge(sch.status)} />
                </div>
                <h2 className="kila-heading text-base font-extrabold text-[#24151C]">
                  {sch.title}
                </h2>
                <p className="text-xs text-[#543D48]">{sch.location}</p>
                {sch.notes && (
                  <p className="text-[11px] text-[#6B535E]">{sch.notes}</p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {sch.status !== "SELESAI" && (
                  <button
                    type="button"
                    onClick={() => handleMarkDone(sch.id)}
                    className="neu-btn px-3.5 py-2 rounded-xl text-xs font-bold text-[#146E4B] inline-flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Tandai Selesai</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDeleteSchedule(sch.id)}
                  className="neu-btn p-2 rounded-xl text-[#A8244B]"
                  aria-label={`Hapus ${sch.title}`}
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
