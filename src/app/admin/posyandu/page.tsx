/**
 * Halaman CMS Kelola Posyandu khusus Admin (`/admin/posyandu`) terhubung ke
 * `GET/POST /api/admin/posyandu` dan `PATCH /api/admin/posyandu/[id]`.
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2D) — arsitektur multi-Posyandu.
 */

"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Building2, Plus } from "lucide-react";
import StatusBadge from "@/components/StatusBadge";

// Struktur unit Posyandu dari GET /api/admin/posyandu
interface AdminPosyanduRow {
  id: string;
  code: string;
  name: string;
  rw: string;
  kelurahan: string;
  kecamatan: string;
  city: string;
  address: string;
  isActive: boolean;
  _count: {
    children: number;
    users: number;
    visits: number;
  };
}

// Komponen halaman CMS Kelola Unit Posyandu
export default function AdminPosyanduPage() {
  const [list, setList] = useState<AdminPosyanduRow[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // State form tambah Posyandu baru
  const [code, setCode] = useState<string>("");
  const [name, setName] = useState<string>("");
  const [rw, setRw] = useState<string>("");
  const [kelurahan, setKelurahan] = useState<string>("");
  const [kecamatan, setKecamatan] = useState<string>("");
  const [city, setCity] = useState<string>("Kota Cilegon");
  const [address, setAddress] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Memuat seluruh Posyandu dari GET /api/admin/posyandu
  const loadList = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/posyandu");
      if (!res.ok) throw new Error("Gagal memuat Posyandu.");
      const json = (await res.json()) as { data?: AdminPosyanduRow[] };
      setList(json.data ?? []);
    } catch {
      setFeedback({ type: "error", text: "Gagal memuat daftar Posyandu." });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadList();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadList]);

  // Menambahkan unit Posyandu baru lewat POST /api/admin/posyandu
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/posyandu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim(),
          name: name.trim(),
          rw: rw.trim(),
          kelurahan: kelurahan.trim(),
          kecamatan: kecamatan.trim(),
          city: city.trim(),
          address: address.trim(),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: "error", text: json.error ?? "Gagal menambah Posyandu." });
        return;
      }
      setCode("");
      setName("");
      setRw("");
      setKelurahan("");
      setKecamatan("");
      setAddress("");
      setFeedback({ type: "success", text: "Posyandu baru berhasil ditambahkan." });
      await loadList();
    } finally {
      setIsSubmitting(false);
    }
  };

  // Mengaktifkan/menonaktifkan Posyandu lewat PATCH /api/admin/posyandu/[id]
  const handleToggleActive = async (row: AdminPosyanduRow) => {
    const res = await fetch(`/api/admin/posyandu/${encodeURIComponent(row.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !row.isActive }),
    });
    if (res.ok) {
      setFeedback({
        type: "success",
        text: `Status ${row.name} diubah menjadi ${!row.isActive ? "Aktif" : "Nonaktif"}.`,
      });
      await loadList();
    }
  };

  return (
    <div className="space-y-6">
      <section>
        <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
          CMS Multi-Wilayah • Administrator
        </p>
        <h1 className="kila-display text-3xl font-extrabold text-[#24151C] mt-1">
          Kelola Posyandu Binaan
        </h1>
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
          placeholder="Kode (mis. CLG-JMB-05)"
          className="md:col-span-3 neu-inset rounded-2xl px-4 py-2.5 text-xs font-semibold outline-none"
          required
        />
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nama Posyandu"
          className="md:col-span-5 neu-inset rounded-2xl px-4 py-2.5 text-xs font-semibold outline-none"
          required
        />
        <input
          type="text"
          value={rw}
          onChange={(e) => setRw(e.target.value)}
          placeholder="RW (mis. 05)"
          className="md:col-span-2 neu-inset rounded-2xl px-4 py-2.5 text-xs font-semibold outline-none"
          required
        />
        <input
          type="text"
          value={kelurahan}
          onChange={(e) => setKelurahan(e.target.value)}
          placeholder="Kelurahan"
          className="md:col-span-2 neu-inset rounded-2xl px-4 py-2.5 text-xs font-semibold outline-none"
          required
        />
        <input
          type="text"
          value={kecamatan}
          onChange={(e) => setKecamatan(e.target.value)}
          placeholder="Kecamatan"
          className="md:col-span-3 neu-inset rounded-2xl px-4 py-2.5 text-xs font-semibold outline-none"
          required
        />
        <input
          type="text"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="Kota / Kabupaten"
          className="md:col-span-3 neu-inset rounded-2xl px-4 py-2.5 text-xs font-semibold outline-none"
          required
        />
        <input
          type="text"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Alamat lengkap balai Posyandu"
          className="md:col-span-4 neu-inset rounded-2xl px-4 py-2.5 text-xs font-semibold outline-none"
          required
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
          Memuat daftar Posyandu...
        </div>
      ) : (
        <div className="space-y-3">
          {list.map((row) => (
            <div
              key={row.id}
              className="neu-surface-sm rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#F2DCE4] text-[#B53D65] flex items-center justify-center shrink-0">
                  <Building2 className="w-4 h-4" />
                </div>
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-extrabold text-[#24151C]">
                      {row.name}
                    </h2>
                    <StatusBadge status={row.isActive ? "Aktif" : "Nonaktif"} />
                  </div>
                  <p className="text-xs text-[#543D48]">
                    {row.code} • RW {row.rw}, Kel. {row.kelurahan}, Kec. {row.kecamatan},{" "}
                    {row.city}
                  </p>
                  <p className="text-[11px] text-[#6B535E] tabular-nums">
                    {row._count.children} balita • {row._count.visits} kunjungan •{" "}
                    {row._count.users} akun kader
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleToggleActive(row)}
                className="neu-btn px-4 py-2 rounded-xl text-xs font-bold text-[#B53D65] shrink-0"
              >
                {row.isActive ? "Nonaktifkan" : "Aktifkan"}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
