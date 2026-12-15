"use client";

import React, { useMemo, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { useKila } from "@/context/KilaContext";
import StatusBadge from "@/components/StatusBadge";

export default function KaderKelolaStokPage() {
  const {
    currentUser,
    posyanduStocks,
    masterStockCatalog,
    addOrTopUpPosyanduStock,
    adjustPosyanduStock,
  } = useKila();

  const posyanduId = currentUser?.posyanduId ?? "pos-melati-04";
  const posyanduName = currentUser?.posyanduName ?? "Posyandu Melati RW 04";

  const myStocks = useMemo(
    () => posyanduStocks.filter((s) => s.posyanduId === posyanduId),
    [posyanduStocks, posyanduId]
  );

  const [selectedMasterId, setSelectedMasterId] = useState<string>(
    masterStockCatalog[0]?.id ?? ""
  );
  const [addedQty, setAddedQty] = useState<number>(10);

  const activeMasterId = masterStockCatalog.some(
    (m) => m.id === selectedMasterId
  )
    ? selectedMasterId
    : (masterStockCatalog[0]?.id ?? "");

  const handleAddStockFromMaster = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMasterId || addedQty <= 0) return;
    addOrTopUpPosyanduStock({
      posyanduId,
      masterId: activeMasterId,
      addedQty: Number(addedQty),
    });
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
          Menu Kader • {posyanduName}
        </p>
        <h1 className="kila-display text-3xl sm:text-4xl font-extrabold text-[#24151C] mt-1">
          Kelola Stok &amp; Imunisasi
        </h1>
        <p className="text-sm text-[#543D48] mt-1">
          Perbarui sisa dosis harian atau tambahkan stok baru berdasarkan
          katalog Master Administrator Puskesmas.
        </p>
      </div>

      {/* Form Tambah Stok Baru (Dropdown dari Master Administrator) */}
      <section className="neu-surface rounded-[28px] p-6 space-y-4">
        <div>
          <h2 className="kila-heading text-lg font-extrabold text-[#24151C]">
            + Tambah Stok Imunisasi / Vitamin Baru
          </h2>
          <p className="text-xs text-[#543D48]">
            Pilihan jenis vaksin &amp; suplemen bersumber langsung dari Master
            Katalog Administrator Puskesmas.
          </p>
        </div>

        <form
          onSubmit={handleAddStockFromMaster}
          className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
        >
          <div className="md:col-span-6">
            <label
              htmlFor="master-stock-dd"
              className="block text-xs font-bold text-[#24151C] mb-1.5"
            >
              Pilih Jenis Imunisasi / Vitamin (Master Puskesmas)
            </label>
            <select
              id="master-stock-dd"
              value={activeMasterId}
              onChange={(e) => setSelectedMasterId(e.target.value)}
              className="w-full neu-inset rounded-2xl px-4 py-3 text-xs font-bold text-[#24151C] outline-none"
            >
              {masterStockCatalog.map((m) => (
                <option key={m.id} value={m.id}>
                  [{m.code}] {m.name} — Sasaran: {m.targetAge} ({m.unit})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="add-stock-qty"
              className="block text-xs font-bold text-[#24151C] mb-1.5"
            >
              Jumlah Dosis / Paket Masuk
            </label>
            <input
              id="add-stock-qty"
              type="number"
              min={1}
              max={500}
              value={addedQty}
              onChange={(e) => setAddedQty(Number(e.target.value))}
              className="w-full neu-inset rounded-2xl px-4 py-3 text-sm font-extrabold text-[#24151C] outline-none tabular-nums"
              required
            />
          </div>

          <div className="md:col-span-3">
            <button
              type="submit"
              className="w-full neu-btn-primary py-3 px-5 rounded-2xl text-xs font-bold text-white flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Tambahkan ke Stok</span>
            </button>
          </div>
        </form>
      </section>

      {/* Daftar Stok Aktif Posyandu */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {myStocks.map((st) => {
          const master = masterStockCatalog.find((m) => m.id === st.masterId);
          if (!master) return null;
          const status =
            st.count === 0 ? "Habis" : st.count <= 10 ? "Terbatas" : "Tersedia";
          return (
            <div
              key={st.id}
              className="neu-surface-sm rounded-3xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold text-[#B53D65]">
                    {master.code} • {master.category}
                  </span>
                  <h3 className="text-sm font-extrabold text-[#24151C]">
                    {master.name}
                  </h3>
                  <p className="text-[11px] text-[#6B535E]">
                    Sasaran: {master.targetAge}
                  </p>
                </div>
                <StatusBadge status={status} />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#E6D4DC]">
                <div>
                  <span className="text-xl font-extrabold text-[#24151C] tabular-nums">
                    {st.count}{" "}
                    <span className="text-xs font-semibold text-[#6B535E]">
                      {master.unit}
                    </span>
                  </span>
                  <p className="text-[10px] text-[#6B535E] tabular-nums">
                    Update {st.updatedAt}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={`Kurangi stok ${master.name}`}
                    onClick={() => adjustPosyanduStock(st.id, -1)}
                    className="neu-btn w-9 h-9 rounded-xl flex items-center justify-center"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Tambah stok ${master.name}`}
                    onClick={() => adjustPosyanduStock(st.id, 1)}
                    className="neu-btn w-9 h-9 rounded-xl flex items-center justify-center text-[#B53D65]"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
