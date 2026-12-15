"use client";

import React, { useState } from "react";
import { Trash2 } from "lucide-react";
import { useKila } from "@/context/KilaContext";
import type { StockCategory } from "@/data/mockKila";

export default function AdminMasterStokPage() {
  const { masterStockCatalog, addMasterStock, deleteMasterStock } = useKila();

  const [code, setCode] = useState<string>("");
  const [name, setName] = useState<string>("");
  const [category, setCategory] = useState<StockCategory>("Vaksin");
  const [unit, setUnit] = useState<string>("dosis");
  const [targetAge, setTargetAge] = useState<string>("");

  const handleAddMaster = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addMasterStock({
      code,
      name,
      unit,
      targetAge,
      category,
    });
    setCode("");
    setName("");
    setTargetAge("");
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
          Pengadaan &amp; Standarisasi Puskesmas
        </p>
        <h1 className="kila-display text-3xl font-extrabold text-[#24151C] mt-1">
          Master Jenis Stok &amp; Imunisasi
        </h1>
        <p className="text-xs text-[#543D48] mt-1">
          Katalog master ini menjadi sumber pilihan dropdown saat Kader
          menambahkan stok baru di Posyandu serta pilihan pemberian pada Sekali
          Catat.
        </p>
      </div>

      <form
        onSubmit={handleAddMaster}
        className="neu-surface rounded-[28px] p-6 grid grid-cols-1 sm:grid-cols-12 gap-4 items-end text-xs"
      >
        <div className="sm:col-span-2">
          <label className="block font-bold mb-1">Kode Item</label>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="VAC-IPV"
            className="w-full neu-inset rounded-2xl px-3.5 py-2.5 font-bold uppercase outline-none"
            required
          />
        </div>

        <div className="sm:col-span-3">
          <label className="block font-bold mb-1">Nama Vaksin / Vitamin</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Polio Suntik (IPV)"
            className="w-full neu-inset rounded-2xl px-3.5 py-2.5 font-semibold outline-none"
            required
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block font-bold mb-1">Kategori</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as StockCategory)}
            className="w-full neu-inset rounded-2xl px-3 py-2.5 font-bold outline-none"
          >
            <option value="Vaksin">Vaksin</option>
            <option value="Suplemen">Suplemen</option>
            <option value="Gizi">Gizi</option>
          </select>
        </div>

        <div className="sm:col-span-2">
          <label className="block font-bold mb-1">Satuan</label>
          <select
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            className="w-full neu-inset rounded-2xl px-3 py-2.5 font-bold outline-none"
          >
            <option value="dosis">dosis</option>
            <option value="kapsul">kapsul</option>
            <option value="paket">paket</option>
            <option value="botol">botol</option>
          </select>
        </div>

        <div className="sm:col-span-3">
          <label className="block font-bold mb-1">Target Usia</label>
          <input
            type="text"
            value={targetAge}
            onChange={(e) => setTargetAge(e.target.value)}
            placeholder="Contoh: 4 & 9 Bulan"
            className="w-full neu-inset rounded-2xl px-3.5 py-2.5 font-semibold outline-none"
            required
          />
        </div>

        <div className="sm:col-span-12 flex justify-end">
          <button
            type="submit"
            className="neu-btn-primary py-2.5 px-5 rounded-full font-bold text-white"
          >
            + Tambah ke Master Katalog
          </button>
        </div>
      </form>

      <div className="neu-surface rounded-[28px] p-6 overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[580px]">
          <thead>
            <tr className="border-b border-[#E5D2DA] text-[11px] font-bold uppercase text-[#6B535E]">
              <th className="py-3 px-3">Kode</th>
              <th className="py-3 px-3">Nama Vaksin / Suplemen</th>
              <th className="py-3 px-3">Kategori</th>
              <th className="py-3 px-3">Target Usia</th>
              <th className="py-3 px-3">Satuan</th>
              <th className="py-3 px-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFE1E7] text-xs">
            {masterStockCatalog.map((m) => (
              <tr key={m.id}>
                <td className="py-3 px-3 font-extrabold text-[#B53D65]">
                  {m.code}
                </td>
                <td className="py-3 px-3 font-bold text-[#24151C]">{m.name}</td>
                <td className="py-3 px-3">{m.category}</td>
                <td className="py-3 px-3 text-[#543D48]">{m.targetAge}</td>
                <td className="py-3 px-3 font-semibold">{m.unit}</td>
                <td className="py-3 px-3 text-right">
                  {masterStockCatalog.length > 1 && (
                    <button
                      type="button"
                      onClick={() => deleteMasterStock(m.id)}
                      aria-label={`Hapus ${m.name}`}
                      className="neu-btn p-2 rounded-xl text-[#A8244B]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
