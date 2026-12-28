/**
 * Halaman Jadwal & Stok Posyandu publik (`/jadwal`) terhubung ke `/api/public/posyandu`,
 * `/api/public/schedules`, dan `/api/public/stocks`.
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2B).
 */

"use client";

import { useEffect, useState } from "react";
import { MapPin } from "lucide-react";
import StatusBadge from "@/components/StatusBadge";

// Struktur unit Posyandu aktif dari /api/public/posyandu
interface PublicPosyandu {
  id: string;
  code: string;
  name: string;
  rw: string;
  kelurahan: string;
  kecamatan: string;
  city: string;
  address: string;
}

// Struktur jadwal kegiatan dari /api/public/schedules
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
}

// Struktur ketersediaan stok dari /api/public/stocks
interface PublicStock {
  id: string;
  posyanduId: string;
  quantity: number;
  status: string;
  updatedAt: string;
  masterStock: {
    id: string;
    name: string;
    unit: string;
    minAgeMonths: number | null;
  };
}

// Memformat tanggal ISO menjadi tanggal singkat Indonesia
function formatDateLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// Memetakan status enum stok database ke label badge UI
function mapStockStatus(status: string): string {
  if (status === "HABIS") return "Habis";
  if (status === "TERBATAS") return "Terbatas";
  return "Tersedia";
}

// Memetakan status enum jadwal database ke label badge UI
function mapScheduleStatus(status: string): string {
  if (status === "SELESAI") return "Selesai";
  if (status === "DIBATALKAN") return "Dibatalkan";
  return "Terjadwal";
}

// Komponen halaman Jadwal & Stok Posyandu publik berbasis REST API
export default function JadwalPosyanduPage() {
  // State daftar Posyandu & pilihan aktif
  const [posyanduList, setPosyanduList] = useState<PublicPosyandu[]>([]);
  const [selectedPosId, setSelectedPosId] = useState<string>("");
  // State jadwal & stok untuk Posyandu terpilih
  const [schedules, setSchedules] = useState<PublicSchedule[]>([]);
  const [stocks, setStocks] = useState<PublicStock[]>([]);
  // State loading & error
  const [isLoadingPos, setIsLoadingPos] = useState<boolean>(true);
  const [isLoadingDetails, setIsLoadingDetails] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");

  // Memuat daftar Posyandu aktif saat halaman pertama dibuka
  useEffect(() => {
    let cancelled = false;
    const loadPosyandu = async () => {
      setIsLoadingPos(true);
      setErrorMsg("");
      try {
        const res = await fetch("/api/public/posyandu");
        if (!res.ok) throw new Error("Gagal memuat daftar Posyandu.");
        const json = (await res.json()) as { data?: PublicPosyandu[] };
        const items = json.data ?? [];
        if (!cancelled) {
          setPosyanduList(items);
          if (items[0]) {
            setSelectedPosId(items[0].id);
          }
        }
      } catch {
        if (!cancelled) {
          setErrorMsg("Gagal memuat daftar Posyandu. Silakan coba muat ulang.");
        }
      } finally {
        if (!cancelled) {
          setIsLoadingPos(false);
        }
      }
    };

    void loadPosyandu();
    return () => {
      cancelled = true;
    };
  }, []);

  // Memuat jadwal & stok setiap kali Posyandu terpilih berubah
  useEffect(() => {
    if (!selectedPosId) return;
    let cancelled = false;
    const loadDetails = async () => {
      setIsLoadingDetails(true);
      setErrorMsg("");
      try {
        const [schRes, stkRes] = await Promise.all([
          fetch(`/api/public/schedules?posyanduId=${encodeURIComponent(selectedPosId)}`),
          fetch(`/api/public/stocks?posyanduId=${encodeURIComponent(selectedPosId)}`),
        ]);
        if (!schRes.ok || !stkRes.ok) {
          throw new Error("Gagal memuat jadwal atau stok.");
        }
        const [schJson, stkJson] = (await Promise.all([
          schRes.json(),
          stkRes.json(),
        ])) as [{ data?: PublicSchedule[] }, { data?: PublicStock[] }];
        if (!cancelled) {
          setSchedules(schJson.data ?? []);
          setStocks(stkJson.data ?? []);
        }
      } catch {
        if (!cancelled) {
          setErrorMsg("Gagal memuat jadwal dan stok Posyandu terpilih.");
        }
      } finally {
        if (!cancelled) {
          setIsLoadingDetails(false);
        }
      }
    };

    void loadDetails();
    return () => {
      cancelled = true;
    };
  }, [selectedPosId]);

  // Objek Posyandu terpilih untuk banner informasi lokasi
  const currentPos =
    posyanduList.find((p) => p.id === selectedPosId) ?? posyanduList[0] ?? null;

  return (
    <div className="space-y-8">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
            Layanan Terbuka Masyarakat
          </p>
          <h1 className="kila-display text-3xl sm:text-5xl font-extrabold text-[#24151C] mt-1">
            Jadwal &amp; Stok Posyandu
          </h1>
          <p className="text-sm text-[#543D48] mt-1">
            Pilih lokasi Posyandu untuk melihat jadwal pelayanan dan stok
            vaksin/vitamin secara langsung.
          </p>
        </div>

        <div className="w-full md:w-80">
          <label
            htmlFor="select-pos-public"
            className="block text-[11px] font-bold text-[#6B535E] mb-1.5"
          >
            Pilih Posyandu Wilayah
          </label>
          <select
            id="select-pos-public"
            disabled={isLoadingPos || posyanduList.length === 0}
            value={selectedPosId}
            onChange={(e) => setSelectedPosId(e.target.value)}
            className="w-full neu-inset rounded-2xl px-4 py-3 text-xs font-bold text-[#24151C] outline-none disabled:opacity-60"
          >
            {isLoadingPos ? (
              <option value="">Memuat Posyandu...</option>
            ) : posyanduList.length === 0 ? (
              <option value="">Belum ada Posyandu aktif</option>
            ) : (
              posyanduList.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — Kel. {p.kelurahan}
                </option>
              ))
            )}
          </select>
        </div>
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-[#FCE8EE] text-[#A8244B] text-xs font-semibold"
        >
          {errorMsg}
        </div>
      )}

      {/* Info Lokasi Posyandu Terpilih */}
      {currentPos && (
        <div className="neu-surface rounded-[28px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="kila-heading text-xl font-extrabold text-[#24151C]">
              {currentPos.name}
            </h2>
            <p className="text-xs text-[#543D48] flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#B53D65] shrink-0" />
              {currentPos.address}
            </p>
            <p className="text-xs text-[#6B535E]">
              Kode Wilayah: {currentPos.code} • RW {currentPos.rw}, Kel.{" "}
              {currentPos.kelurahan}, {currentPos.city}
            </p>
          </div>
          <div className="neu-inset rounded-2xl px-4 py-3 text-xs text-[#543D48] max-w-xs">
            <strong className="text-[#B53D65] block mb-0.5">
              Prioritas Antrean:
            </strong>
            Bayi usia termuda didahulukan. Layanan 100% gratis, wajib membawa
            Buku KIA.
          </div>
        </div>
      )}

      {/* Daftar Jadwal Kegiatan */}
      <section className="space-y-4">
        <h3 className="kila-heading text-xl font-extrabold text-[#24151C]">
          Agenda Kegiatan Terjadwal
        </h3>
        {isLoadingDetails ? (
          <div className="neu-surface-sm rounded-3xl p-6 text-xs text-[#6B535E]">
            Memuat jadwal kegiatan Posyandu...
          </div>
        ) : schedules.length === 0 ? (
          <div className="neu-surface-sm rounded-3xl p-6 text-xs text-[#543D48]">
            Belum ada jadwal kegiatan tercatat untuk Posyandu ini.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {schedules.map((sch) => (
              <div
                key={sch.id}
                className="neu-surface-sm rounded-3xl p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#B53D65] tabular-nums">
                    {formatDateLabel(sch.eventDate)} • {sch.startTime}–
                    {sch.endTime} WIB
                  </span>
                  <StatusBadge status={mapScheduleStatus(sch.status)} />
                </div>
                <h4 className="kila-heading text-base font-extrabold text-[#24151C]">
                  {sch.title}
                </h4>
                <p className="text-xs font-semibold text-[#543D48]">
                  {sch.location}
                </p>
                {sch.notes && (
                  <p className="text-xs text-[#6B535E]">{sch.notes}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Ketersediaan Stok Vaksin & Vitamin */}
      <section className="space-y-4">
        <h3 className="kila-heading text-xl font-extrabold text-[#24151C]">
          Ketersediaan Vaksin &amp; Vitamin ({currentPos?.name ?? "Posyandu"})
        </h3>
        {isLoadingDetails ? (
          <div className="neu-surface-sm rounded-3xl p-6 text-xs text-[#6B535E]">
            Memuat data stok vaksin &amp; vitamin...
          </div>
        ) : stocks.length === 0 ? (
          <div className="neu-surface-sm rounded-3xl p-6 text-xs text-[#543D48]">
            Belum ada data stok vaksin/vitamin yang diinput oleh kader Posyandu
            ini.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {stocks.map((st) => (
              <div
                key={st.id}
                className="neu-surface-sm rounded-3xl p-5 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-extrabold text-[#24151C]">
                      {st.masterStock.name}
                    </p>
                    <p className="text-[11px] text-[#6B535E]">
                      {st.masterStock.minAgeMonths !== null
                        ? `Sasaran: ≥ ${st.masterStock.minAgeMonths} bulan`
                        : "Sasaran: Balita Posyandu"}
                    </p>
                  </div>
                  <StatusBadge status={mapStockStatus(st.status)} />
                </div>
                <div className="flex items-baseline justify-between pt-2 border-t border-[#E6D4DC]">
                  <span className="text-[11px] text-[#6B535E] tabular-nums">
                    Update {formatDateLabel(st.updatedAt)}
                  </span>
                  <span className="text-lg font-extrabold text-[#24151C] tabular-nums">
                    {st.quantity}{" "}
                    <span className="text-xs font-semibold text-[#6B535E]">
                      {st.masterStock.unit}
                    </span>
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
