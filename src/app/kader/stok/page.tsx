/**
 * Halaman Kelola Stok & Imunisasi Kader (`/kader/stok`) terhubung ke `GET/POST /api/kader/stocks`
 * dan `PATCH /api/kader/stocks/[id]`.
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2C) — sumber dropdown dari MasterStock Admin.
 */

"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Syringe } from "lucide-react";
import StatusBadge from "@/components/StatusBadge";

// Struktur katalog master stok aktif dari server
interface MasterStockOption {
  id: string;
  code: string;
  name: string;
  category: string;
  unit: string;
  minAgeMonths: number | null;
}

// Struktur stok milik Posyandu Kader
interface KaderPosyanduStock {
  id: string;
  quantity: number;
  lowThreshold: number;
  status: string;
  updatedAt: string;
  masterStock: MasterStockOption;
}

// Memetakan enum status stok ke label StatusBadge
function mapStockLabel(status: string): string {
  if (status === "HABIS") return "Habis";
  if (status === "TERBATAS") return "Terbatas";
  return "Tersedia";
}

// Komponen halaman Kelola Stok Kader
export default function KaderStokPage() {
  // State stok Posyandu & katalog MasterStock aktif
  const [stocks, setStocks] = useState<KaderPosyanduStock[]>([]);
  const [masterCatalog, setMasterCatalog] = useState<MasterStockOption[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // State form tambah stok dari dropdown MasterStock
  const [selectedMasterId, setSelectedMasterId] = useState<string>("");
  const [newQuantity, setNewQuantity] = useState<number>(20);
  const [newLowThreshold, setNewLowThreshold] = useState<number>(10);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Memuat stok Posyandu & katalog MasterStock aktif dari server
  const loadStocks = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/kader/stocks");
      if (!res.ok) throw new Error("Gagal memuat stok Posyandu.");
      const json = (await res.json()) as {
        data?: {
          stocks: KaderPosyanduStock[];
          masterCatalog: MasterStockOption[];
        };
      };
      const loadedCatalog = json.data?.masterCatalog ?? [];
      setStocks(json.data?.stocks ?? []);
      setMasterCatalog(loadedCatalog);
      if (loadedCatalog[0]) {
        setSelectedMasterId((prev) =>
          loadedCatalog.some((m) => m.id === prev) ? prev : loadedCatalog[0].id
        );
      }
    } catch {
      setFeedback({ type: "error", text: "Gagal memuat data stok Posyandu." });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadStocks();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadStocks]);

  // Menambahkan/memperbarui jenis stok dari dropdown MasterStock Admin
  const handleAddStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMasterId) return;
    setFeedback(null);
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/kader/stocks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          masterStockId: selectedMasterId,
          quantity: newQuantity,
          lowThreshold: newLowThreshold,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: "error", text: json.error ?? "Gagal menambah stok." });
        return;
      }
      setFeedback({ type: "success", text: "Stok Posyandu berhasil diperbarui." });
      await loadStocks();
    } catch {
      setFeedback({ type: "error", text: "Gangguan jaringan saat menyimpan stok." });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Menyesuaikan jumlah stok harian (+ / -) lewat PATCH /api/kader/stocks/[id]
  const handleAdjustQuantity = async (stock: KaderPosyanduStock, delta: number) => {
    const nextQty = Math.max(0, stock.quantity + delta);
    setFeedback(null);
    try {
      const res = await fetch(`/api/kader/stocks/${encodeURIComponent(stock.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity: nextQty }),
      });
      if (!res.ok) {
        setFeedback({ type: "error", text: "Gagal memperbarui jumlah stok." });
        return;
      }
      await loadStocks();
    } catch {
      setFeedback({ type: "error", text: "Gangguan jaringan saat mengubah stok." });
    }
  };

  return (
    <div className="space-y-6">
      <section>
        <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
          Manajemen Logistik • Panel Kader
        </p>
        <h1 className="kila-display text-3xl sm:text-4xl font-extrabold text-[#24151C] mt-1">
          Kelola Stok &amp; Imunisasi
        </h1>
        <p className="text-xs sm:text-sm text-[#543D48] mt-1">
          Perbarui stok harian atau tambah jenis vaksin/vitamin baru dari katalog
          Master Administrator Puskesmas.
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

      {/* Form Tambah Stok dari Dropdown MasterStock */}
      <form
        onSubmit={handleAddStock}
        className="neu-surface rounded-[28px] p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
      >
        <div className="md:col-span-5">
          <label className="block text-xs font-bold text-[#24151C] mb-1.5">
            Pilih Jenis Stok (Master Katalog Admin)
          </label>
          <select
            value={selectedMasterId}
            onChange={(e) => setSelectedMasterId(e.target.value)}
            className="w-full neu-inset rounded-2xl px-4 py-3 text-xs font-bold outline-none"
            required
          >
            {masterCatalog.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.code} • {m.unit})
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-bold text-[#24151C] mb-1.5">
            Jumlah Stok
          </label>
          <input
            type="number"
            min={0}
            value={newQuantity}
            onChange={(e) => setNewQuantity(Math.max(0, Number(e.target.value)))}
            className="w-full neu-inset rounded-2xl px-4 py-3 text-xs font-bold outline-none tabular-nums"
            required
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-bold text-[#24151C] mb-1.5">
            Ambang Terbatas
          </label>
          <input
            type="number"
            min={0}
            value={newLowThreshold}
            onChange={(e) => setNewLowThreshold(Math.max(0, Number(e.target.value)))}
            className="w-full neu-inset rounded-2xl px-4 py-3 text-xs font-bold outline-none tabular-nums"
            required
          />
        </div>

        <div className="md:col-span-3">
          <button
            type="submit"
            disabled={isSubmitting || !selectedMasterId}
            className="w-full neu-btn-primary py-3 rounded-2xl text-xs font-bold text-white inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
          >
            <Plus className="w-4 h-4" />
            <span>{isSubmitting ? "Menyimpan..." : "Simpan Stok"}</span>
          </button>
        </div>
      </form>

      {/* Daftar Stok Aktif Posyandu */}
      {isLoading ? (
        <div className="neu-surface-sm rounded-3xl p-6 text-xs text-[#6B535E]">
          Memuat daftar stok Posyandu...
        </div>
      ) : stocks.length === 0 ? (
        <div className="neu-surface-sm rounded-3xl p-6 text-xs text-[#543D48]">
          Belum ada stok tercatat di Posyandu ini. Tambahkan stok dari formulir di atas.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {stocks.map((stk) => (
            <div
              key={stk.id}
              className="neu-surface-sm rounded-3xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <div className="w-9 h-9 rounded-2xl bg-[#F2DCE4] text-[#B53D65] flex items-center justify-center shrink-0">
                    <Syringe className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-[#24151C]">
                      {stk.masterStock.name}
                    </p>
                    <p className="text-[11px] text-[#6B535E]">
                      {stk.masterStock.code} • {stk.masterStock.category}
                    </p>
                  </div>
                </div>
                <StatusBadge status={mapStockLabel(stk.status)} />
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#E6D4DC]">
                <button
                  type="button"
                  onClick={() => handleAdjustQuantity(stk, -1)}
                  className="neu-btn w-9 h-9 rounded-xl text-base font-extrabold text-[#B53D65]"
                  aria-label={`Kurangi ${stk.masterStock.name}`}
                >
                  −
                </button>
                <div className="text-center">
                  <p className="text-xl font-extrabold text-[#24151C] tabular-nums">
                    {stk.quantity}
                  </p>
                  <p className="text-[11px] text-[#6B535E]">{stk.masterStock.unit}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleAdjustQuantity(stk, 1)}
                  className="neu-btn w-9 h-9 rounded-xl text-base font-extrabold text-[#B53D65]"
                  aria-label={`Tambah ${stk.masterStock.name}`}
                >
                  +
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
