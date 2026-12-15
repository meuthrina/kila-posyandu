"use client";

import React, { useState } from "react";
import { Trash2 } from "lucide-react";
import { useKila } from "@/context/KilaContext";
import StatusBadge from "@/components/StatusBadge";

export default function AdminPosyanduPage() {
  const { posyanduList, addPosyandu, updatePosyandu, deletePosyandu } =
    useKila();

  const [name, setName] = useState<string>("");
  const [kelurahan, setKelurahan] = useState<string>("");
  const [address, setAddress] = useState<string>("");
  const [leadKader, setLeadKader] = useState<string>("");

  const handleAddPosyandu = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addPosyandu({
      name,
      kelurahan,
      address,
      leadKader,
    });
    setName("");
    setKelurahan("");
    setAddress("");
    setLeadKader("");
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
          Master Wilayah
        </p>
        <h1 className="kila-display text-3xl font-extrabold text-[#24151C] mt-1">
          Kelola Posyandu Binaan
        </h1>
        <p className="text-xs text-[#543D48] mt-1">
          Posyandu yang ditambahkan di sini otomatis muncul pada pilihan
          dropdown Login/Daftar Kader dan halaman Jadwal Publik.
        </p>
      </div>

      <form
        onSubmit={handleAddPosyandu}
        className="neu-surface rounded-[28px] p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs"
      >
        <div>
          <label className="block font-bold mb-1">Nama Posyandu</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Posyandu Teratai RW 05"
            className="w-full neu-inset rounded-2xl px-4 py-2.5 font-semibold outline-none"
            required
          />
        </div>
        <div>
          <label className="block font-bold mb-1">Kelurahan / Kecamatan</label>
          <input
            type="text"
            value={kelurahan}
            onChange={(e) => setKelurahan(e.target.value)}
            placeholder="Contoh: Kel. Gedong Dalem, Kota Cilegon"
            className="w-full neu-inset rounded-2xl px-4 py-2.5 font-semibold outline-none"
            required
          />
        </div>
        <div>
          <label className="block font-bold mb-1">Alamat Lengkap Balai</label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Contoh: Balai RW 05, Kel. Gedong Dalem..."
            className="w-full neu-inset rounded-2xl px-4 py-2.5 font-semibold outline-none"
            required
          />
        </div>
        <div>
          <label className="block font-bold mb-1">Nama Kader Koordinator</label>
          <input
            type="text"
            value={leadKader}
            onChange={(e) => setLeadKader(e.target.value)}
            placeholder="Contoh: Ibu Wulan"
            className="w-full neu-inset rounded-2xl px-4 py-2.5 font-semibold outline-none"
            required
          />
        </div>
        <div className="sm:col-span-2 flex justify-end">
          <button
            type="submit"
            className="neu-btn-primary px-5 py-2.5 rounded-full font-bold text-white"
          >
            + Tambah Posyandu Binaan
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {posyanduList.map((p) => (
          <div
            key={p.id}
            className="neu-surface-sm rounded-3xl p-5 flex flex-col justify-between gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <h3 className="text-sm font-extrabold text-[#24151C]">
                  {p.name}
                </h3>
                <p className="text-xs font-semibold text-[#B53D65]">
                  {p.kelurahan}
                </p>
                <p className="text-xs text-[#543D48]">{p.address}</p>
                <p className="text-[11px] text-[#6B535E]">
                  Koordinator: {p.leadKader}
                </p>
              </div>
              <StatusBadge status={p.status} />
            </div>

            <div className="pt-3 border-t border-[#E6D4DC] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() =>
                  updatePosyandu(p.id, {
                    status: p.status === "Aktif" ? "Nonaktif" : "Aktif",
                  })
                }
                className="neu-btn px-3.5 py-1.5 rounded-xl text-xs font-bold text-[#543D48]"
              >
                {p.status === "Aktif" ? "Nonaktifkan" : "Aktifkan"}
              </button>

              {posyanduList.length > 1 && (
                <button
                  type="button"
                  onClick={() => deletePosyandu(p.id)}
                  aria-label={`Hapus ${p.name}`}
                  className="neu-btn p-2 rounded-xl text-[#A8244B]"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
