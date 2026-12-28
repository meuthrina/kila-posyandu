/**
 * Halaman CMS Master Jenis Stok khusus Admin (`/admin/master-stok`) terhubung ke
 * `GET/POST /api/admin/master-stocks` dan `PATCH /api/admin/master-stocks/[id]`.
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2D).
 */

"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Layers, Plus } from "lucide-react";
import StatusBadge from "@/components/StatusBadge";

// Struktur item MasterStock dari API Admin
interface AdminMasterStock {
  id: string;
  code: string;
  name: string;
  category: "VAKSIN" | "VITAMIN" | "OBAT";
  unit: string;
  minAgeMonths: number | null;
  description: string | null;
  isActive: boolean;
}

// Komponen halaman CMS Katalog Master Jenis Stok
export default function AdminMasterStokPage() {
  const [items, setItems] = useState<AdminMasterStock[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // State form tambah master stok
  const [code, setCode] = useState<string>("");
  const [name, setName] = useState<string>("");
  const [category, setCategory] = useState<AdminMasterStock["category"]>("VAKSIN");
  const [unit, setUnit] = useState<string>("dosis");
  const [minAgeMonths, setMinAgeMonths] = useState<string>("0");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Memuat seluruh katalog MasterStock
  const loadItems = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/master-stocks");
      if (!res.ok) throw new Error("Gagal memuat master stok.");
      const json = (await res.json()) as { data?: AdminMasterStock[] };
      setItems(json.data ?? []);
    } catch {
      setFeedback({ type: "error", text: "Gagal memuat katalog master stok." });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadItems();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadItems]);

  // Menambahkan item MasterStock baru lewat POST /api/admin/master-stocks
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/master-stocks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim(),
          name: name.trim(),
          category,
          unit: unit.trim(),
          minAgeMonths: minAgeMonths !== "" ? Number(minAgeMonths) : null,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: "error", text: json.error ?? "Gagal menambah master stok." });
        return;
      }
      setCode("");
      setName("");
      setFeedback({ type: "success", text: "Jenis master stok baru berhasil ditambahkan." });
      await loadItems();
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle status aktif MasterStock lewat PATCH /api/admin/master-stocks/[id]
  const handleToggleActive = async (item: AdminMasterStock) => {
    const res = await fetch(`/api/admin/master-stocks/${encodeURIComponent(item.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !item.isActive }),
    });
    if (res.ok) {
      setFeedback({ type: "success", text: `Status ${item.name} diperbarui.` });
      await loadItems();
    }
  };

  return (
    <div className="space-y-6">
      <section>
        <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
          Katalog Sistem • Administrator
        </p>
        <h1 className="kila-display text-3xl font-extrabold text-[#24151C] mt-1">
          Master Jenis Stok Vaksin &amp; Suplemen
        </h1>
        <p className="text-xs text-[#543D48] mt-1">
          Item aktif di sini menjadi sumber dropdown stok pada seluruh panel Kader.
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

      <form
        onSubmit={handleCreate}
        className="neu-surface rounded-[28px] p-6 grid grid-cols-1 md:grid-cols-12 gap-3.5"
      >
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Kode (mis. VAC-IPV)"
          className="md:col-span-2 neu-inset rounded-2xl px-4 py-2.5 text-xs font-semibold outline-none"
          required
        />
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nama Vaksin / Vitamin"
          className="md:col-span-4 neu-inset rounded-2xl px-4 py-2.5 text-xs font-semibold outline-none"
          required
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as AdminMasterStock["category"])}
          className="md:col-span-2 neu-inset rounded-2xl px-3 py-2.5 text-xs font-bold outline-none"
        >
          <option value="VAKSIN">VAKSIN</option>
          <option value="VITAMIN">VITAMIN</option>
          <option value="OBAT">OBAT</option>
        </select>
        <input
          type="text"
          value={unit}
          onChange={(e) => setUnit(e.target.value)}
          placeholder="Satuan (dosis/kapsul)"
          className="md:col-span-1 neu-inset rounded-2xl px-3 py-2.5 text-xs font-semibold outline-none"
          required
        />
        <input
          type="number"
          min={0}
          max={60}
          value={minAgeMonths}
          onChange={(e) => setMinAgeMonths(e.target.value)}
          placeholder="Min Bln"
          className="md:col-span-1 neu-inset rounded-2xl px-3 py-2.5 text-xs font-semibold outline-none tabular-nums"
        />
        <button
          type="submit"
          disabled={isSubmitting}
          className="md:col-span-2 neu-btn-primary py-2.5 rounded-2xl text-xs font-bold text-white inline-flex items-center justify-center gap-1 disabled:opacity-60"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah</span>
        </button>
      </form>

      {isLoading ? (
        <div className="neu-surface-sm rounded-3xl p-6 text-xs text-[#6B535E]">
          Memuat katalog master stok...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="neu-surface-sm rounded-3xl p-5 flex items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-2xl bg-[#F2DCE4] text-[#B53D65] flex items-center justify-center shrink-0">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-extrabold text-[#24151C]">
                      {item.name}
                    </p>
                    <StatusBadge status={item.isActive ? "Aktif" : "Nonaktif"} />
                  </div>
                  <p className="text-xs text-[#543D48] mt-0.5">
                    {item.code} • {item.category} • Satuan: {item.unit}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleToggleActive(item)}
                className="neu-btn px-3.5 py-2 rounded-xl text-xs font-bold text-[#B53D65] shrink-0"
              >
                {item.isActive ? "Nonaktifkan" : "Aktifkan"}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
