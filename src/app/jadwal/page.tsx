"use client";

import { useState } from "react";
import { MapPin } from "lucide-react";
import { useKila } from "@/context/KilaContext";
import StatusBadge from "@/components/StatusBadge";

export default function JadwalPosyanduPage() {
  const { posyanduList, schedules, posyanduStocks, masterStockCatalog } =
    useKila();

  const [selectedPosId, setSelectedPosId] = useState<string>(
    posyanduList[0]?.id ?? "pos-melati-04"
  );

  const currentPos =
    posyanduList.find((p) => p.id === selectedPosId) ?? posyanduList[0];

  const activePosId = currentPos?.id ?? selectedPosId;

  const filteredSchedules = schedules
    .filter((s) => s.posyanduId === activePosId)
    .sort((a, b) => a.dateISO.localeCompare(b.dateISO));

  const filteredStocks = posyanduStocks.filter(
    (s) => s.posyanduId === activePosId
  );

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
            Pilih lokasi Posyandu di Kota Cilegon untuk melihat jadwal pelayanan
            dan stok vaksin/vitamin secara langsung.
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
            value={activePosId}
            onChange={(e) => setSelectedPosId(e.target.value)}
            className="w-full neu-inset rounded-2xl px-4 py-3 text-xs font-bold text-[#24151C] outline-none"
          >
            {posyanduList.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — {p.kelurahan}
              </option>
            ))}
          </select>
        </div>
      </section>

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
              Koordinator Kader: {currentPos.leadKader}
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
        {filteredSchedules.length === 0 ? (
          <div className="neu-surface-sm rounded-3xl p-6 text-xs text-[#543D48]">
            Belum ada jadwal kegiatan tercatat untuk Posyandu ini.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredSchedules.map((sch) => (
              <div
                key={sch.id}
                className="neu-surface-sm rounded-3xl p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#B53D65] tabular-nums">
                    {sch.dateISO} • {sch.timeRange}
                  </span>
                  <StatusBadge status={sch.status} />
                </div>
                <h4 className="kila-heading text-base font-extrabold text-[#24151C]">
                  {sch.title}
                </h4>
                <p className="text-xs font-semibold text-[#543D48]">
                  {sch.focusService}
                </p>
                <p className="text-xs text-[#6B535E]">{sch.note}</p>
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
        {filteredStocks.length === 0 ? (
          <div className="neu-surface-sm rounded-3xl p-6 text-xs text-[#543D48]">
            Belum ada data stok vaksin/vitamin yang diinput oleh kader Posyandu
            ini.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredStocks.map((st) => {
              const master = masterStockCatalog.find(
                (m) => m.id === st.masterId
              );
              if (!master) return null;
              const status =
                st.count === 0
                  ? "Habis"
                  : st.count <= 10
                    ? "Terbatas"
                    : "Tersedia";
              return (
                <div
                  key={st.id}
                  className="neu-surface-sm rounded-3xl p-5 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-extrabold text-[#24151C]">
                        {master.name}
                      </p>
                      <p className="text-[11px] text-[#6B535E]">
                        Sasaran: {master.targetAge}
                      </p>
                    </div>
                    <StatusBadge status={status} />
                  </div>
                  <div className="flex items-baseline justify-between pt-2 border-t border-[#E6D4DC]">
                    <span className="text-[11px] text-[#6B535E] tabular-nums">
                      Update {st.updatedAt}
                    </span>
                    <span className="text-lg font-extrabold text-[#24151C] tabular-nums">
                      {st.count}{" "}
                      <span className="text-xs font-semibold text-[#6B535E]">
                        {master.unit}
                      </span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
