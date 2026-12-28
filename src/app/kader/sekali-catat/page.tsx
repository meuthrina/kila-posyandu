/**
 * Halaman Sekali Catat Kader (`/kader/sekali-catat`) terhubung ke `/api/kader/children`,
 * `/api/kader/visits`, `/api/kader/stocks`, serta antrean sinkronisasi offline (`offlineQueue.ts`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2C & 3.3),
 *        docs/context/audit-etika-AI.md (R1 WHO deterministik non-AI, R3 consent UU PDP & perangkat bersama),
 *        docs/context/changelog-keputusan.md (ADR-006).
 */

"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  CloudOff,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Wifi,
  X,
} from "lucide-react";
import { useSession } from "@/lib/auth-client";
import {
  clearSyncedVisits,
  createClientMutationId,
  enqueueOfflineVisit,
  readOfflineQueue,
  syncOfflineQueue,
  type OfflineVisitQueueItem,
} from "@/lib/offlineQueue";
import {
  computeWhoAssessment,
  formatIdNumber,
  formatZScore,
} from "@/lib/whoCalculator";
import StatusBadge from "@/components/StatusBadge";

// Struktur balita dari GET /api/kader/children
interface KaderChild {
  id: string;
  kmsCode: string;
  fullName: string;
  maskedName: string;
  gender: "L" | "P";
  birthDate: string;
  guardianName: string;
  guardianPhoneLast4: string;
  allergies: string | null;
  visits: Array<{
    id: string;
    visitDate: string;
    ageMonths: number;
    weightKg: number;
    heightCm: number;
    statusTbu: string;
  }>;
}

// Struktur opsi stok aktif Posyandu untuk centang imunisasi/vitamin Sekali Catat
interface KaderStockOption {
  id: string;
  quantity: number;
  masterStock: {
    id: string;
    name: string;
    unit: string;
  };
}

// Menghitung perkiraan usia bulan dari tanggal lahir
function calcAgeMonths(birthDateIso: string): number {
  const dob = new Date(birthDateIso);
  if (Number.isNaN(dob.getTime())) return 12;
  const now = new Date();
  const months =
    (now.getFullYear() - dob.getFullYear()) * 12 +
    (now.getMonth() - dob.getMonth());
  return Math.max(0, Math.min(60, months));
}

// Komponen halaman Sekali Catat dengan stepper ramah kader senior & offline sync queue
export default function KaderSekaliCatatPage() {
  const { data: session } = useSession();
  // ID akun & Posyandu untuk isolasi key localStorage antrean offline
  const userId = session?.user?.id ?? "";
  const posyanduId =
    typeof session?.user?.posyanduId === "string" ? session.user.posyanduId : "";

  // State data balita & stok Posyandu dari server
  const [childrenList, setChildrenList] = useState<KaderChild[]>([]);
  const [stockOptions, setStockOptions] = useState<KaderStockOption[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [feedback, setFeedback] = useState<{ type: "success" | "info" | "error"; text: string } | null>(null);

  // State pencarian & pemilihan balita aktif
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedChildId, setSelectedChildId] = useState<string>("");

  // State input antropometri Sekali Catat
  const [ageMonths, setAgeMonths] = useState<number>(12);
  const [weightKg, setWeightKg] = useState<number>(9.5);
  const [heightCm, setHeightCm] = useState<number>(75.0);
  const [muacCm, setMuacCm] = useState<number>(14.0);
  const [headCircCm, setHeadCircCm] = useState<number>(46.0);
  const [selectedGiven, setSelectedGiven] = useState<string[]>([]);
  const [notes, setNotes] = useState<string>("");
  const [isSavingVisit, setIsSavingVisit] = useState<boolean>(false);

  // State status jaringan & simulasi offline + antrean localStorage
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [simulateOffline, setSimulateOffline] = useState<boolean>(false);
  const [offlineQueue, setOfflineQueue] = useState<OfflineVisitQueueItem[]>([]);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // State modal tambah balita baru (wajib consent UU PDP)
  const [showAddChild, setShowAddChild] = useState<boolean>(false);
  const [newFullName, setNewFullName] = useState<string>("");
  const [newGender, setNewGender] = useState<"L" | "P">("L");
  const [newBirthDate, setNewBirthDate] = useState<string>("2025-06-01");
  const [newGuardianName, setNewGuardianName] = useState<string>("");
  const [newGuardianPhone, setNewGuardianPhone] = useState<string>("");
  const [newAllergies, setNewAllergies] = useState<string>("");
  const [newConsent, setNewConsent] = useState<boolean>(false);
  const [isCreatingChild, setIsCreatingChild] = useState<boolean>(false);

  // Memuat daftar balita dan opsi stok dari REST API Kader
  const loadKaderData = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg("");
    try {
      const [childRes, stockRes] = await Promise.all([
        fetch("/api/kader/children"),
        fetch("/api/kader/stocks"),
      ]);
      if (!childRes.ok || !stockRes.ok) {
        throw new Error("Gagal memuat data Posyandu.");
      }
      const [childJson, stockJson] = (await Promise.all([
        childRes.json(),
        stockRes.json(),
      ])) as [
        { data?: KaderChild[] },
        { data?: { stocks: KaderStockOption[] } },
      ];
      const loadedChildren = childJson.data ?? [];
      setChildrenList(loadedChildren);
      setStockOptions(stockJson.data?.stocks ?? []);
      if (loadedChildren[0]) {
        setSelectedChildId((prev) =>
          loadedChildren.some((c) => c.id === prev) ? prev : loadedChildren[0].id
        );
      }
    } catch {
      setErrorMsg("Gagal memuat daftar balita & stok. Pastikan koneksi stabil.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadKaderData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadKaderData]);

  // Menyinkronkan status koneksi browser dan memuat antrean offline terisolasi
  useEffect(() => {
    const syncNetwork = () => setIsOnline(navigator.onLine);
    syncNetwork();
    window.addEventListener("online", syncNetwork);
    window.addEventListener("offline", syncNetwork);
    return () => {
      window.removeEventListener("online", syncNetwork);
      window.removeEventListener("offline", syncNetwork);
    };
  }, []);

  useEffect(() => {
    if (!userId || !posyanduId) return;
    // Membaca antrean offline khusus (userId, posyanduId) lewat microtask aman
    const timer = setTimeout(() => {
      setOfflineQueue(readOfflineQueue(userId, posyanduId));
    }, 0);
    return () => clearTimeout(timer);
  }, [userId, posyanduId]);

  // Balita terpilih & daftar terfilter
  const filteredChildren = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return childrenList;
    return childrenList.filter(
      (c) =>
        c.fullName.toLowerCase().includes(q) ||
        c.kmsCode.toLowerCase().includes(q) ||
        c.guardianName.toLowerCase().includes(q)
    );
  }, [childrenList, searchQuery]);

  const activeChild =
    childrenList.find((c) => c.id === selectedChildId) ?? childrenList[0] ?? null;

  // Memilih balita dan mengisi default antropometri dari kunjungan terakhirnya
  const handleSelectChild = (child: KaderChild) => {
    setSelectedChildId(child.id);
    const last = child.visits[0];
    setAgeMonths(last ? last.ageMonths : calcAgeMonths(child.birthDate));
    setWeightKg(last ? last.weightKg : 9.5);
    setHeightCm(last ? last.heightCm : 75.0);
    setSelectedGiven([]);
    setNotes("");
    setFeedback(null);
  };

  // Pratinjau skrining WHO deterministik real-time (bukan AI)
  const previewAssessment = useMemo(() => {
    const genderLabel =
      activeChild?.gender === "P" ? "Perempuan" : "Laki-laki";
    return computeWhoAssessment({
      ageMonths,
      gender: genderLabel,
      bb: weightKg,
      tb: heightCm,
    });
  }, [activeChild, ageMonths, weightKg, heightCm]);

  // Toggle centang item imunisasi/vitamin
  const toggleGivenItem = (name: string) => {
    setSelectedGiven((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  // Menyimpan kunjungan ke POST /api/kader/visits atau masuk ke antrean offline saat offline/gagal jaringan
  const handleSubmitVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChild || !userId || !posyanduId) return;
    setFeedback(null);
    setIsSavingVisit(true);

    const mutationId = createClientMutationId();
    const visitPayload = {
      childId: activeChild.id,
      visitDate: new Date().toISOString(),
      ageMonths,
      weightKg,
      heightCm,
      headCircCm,
      muacCm,
      givenItems: selectedGiven,
      notes: notes.trim() || null,
    };

    // Jika mode simulasi offline atau koneksi putus, simpan langsung ke antrean localStorage
    if (simulateOffline || !isOnline) {
      const queued = enqueueOfflineVisit(userId, posyanduId, {
        clientMutationId: mutationId,
        childMaskedName: activeChild.maskedName,
        payload: visitPayload,
      });
      setOfflineQueue(queued.items);
      setSelectedGiven([]);
      setNotes("");
      setFeedback({
        type: "info",
        text: `Kunjungan ${activeChild.maskedName} disimpan ke antrean offline lokal (status: pending).`,
      });
      setIsSavingVisit(false);
      return;
    }

    try {
      const res = await fetch("/api/kader/visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...visitPayload,
          clientMutationId: mutationId,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };

      if (!res.ok) {
        setFeedback({
          type: "error",
          text: json.error ?? "Gagal menyimpan kunjungan ke server.",
        });
        return;
      }

      setSelectedGiven([]);
      setNotes("");
      setFeedback({
        type: "success",
        text: `Kunjungan ${activeChild.maskedName} berhasil disimpan ke server & Z-score WHO diperbarui.`,
      });
      await loadKaderData();
    } catch {
      // Fallback otomatis ke antrean offline bila terjadi gangguan jaringan
      const queued = enqueueOfflineVisit(userId, posyanduId, {
        clientMutationId: mutationId,
        childMaskedName: activeChild.maskedName,
        payload: visitPayload,
      });
      setOfflineQueue(queued.items);
      setFeedback({
        type: "info",
        text: "Koneksi terputus — kunjungan otomatis disimpan ke antrean offline lokal.",
      });
    } finally {
      setIsSavingVisit(false);
    }
  };

  // Menyinkronkan seluruh item pending/failed di antrean offline ke server secara idempoten
  const handleSyncOfflineQueue = async () => {
    if (!userId || !posyanduId) return;
    if (simulateOffline || !isOnline) {
      setFeedback({
        type: "error",
        text: "Matikan simulasi offline atau pastikan koneksi internet aktif sebelum sinkronisasi.",
      });
      return;
    }

    setIsSyncing(true);
    try {
      const result = await syncOfflineQueue(userId, posyanduId);
      setOfflineQueue(result.items);
      setFeedback({
        type: result.failedCount > 0 ? "info" : "success",
        text: `Sinkronisasi selesai: ${result.syncedCount} berhasil, ${result.failedCount} gagal.`,
      });
      if (result.syncedCount > 0) {
        await loadKaderData();
      }
    } finally {
      setIsSyncing(false);
    }
  };

  // Menghapus item yang sudah synced dari localStorage (kebersihan perangkat bersama)
  const handleClearSynced = () => {
    if (!userId || !posyanduId) return;
    setOfflineQueue(clearSyncedVisits(userId, posyanduId));
  };

  // Menambahkan balita baru ke Posyandu melalui POST /api/kader/children (wajib consent UU PDP)
  const handleCreateChild = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newConsent) {
      setFeedback({
        type: "error",
        text: "Centang persetujuan eksplisit orang tua/wali (UU PDP) wajib diisi.",
      });
      return;
    }

    setIsCreatingChild(true);
    try {
      const res = await fetch("/api/kader/children", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: newFullName.trim(),
          gender: newGender,
          birthDate: newBirthDate,
          guardianName: newGuardianName.trim(),
          guardianPhone: newGuardianPhone.trim(),
          allergies: newAllergies.trim() || null,
          consentGiven: true,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        data?: KaderChild;
        error?: string;
      };
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: json.error ?? "Gagal mendaftarkan balita baru.",
        });
        return;
      }

      setShowAddChild(false);
      setNewFullName("");
      setNewGuardianName("");
      setNewGuardianPhone("");
      setNewAllergies("");
      setNewConsent(false);
      setFeedback({
        type: "success",
        text: "Balita baru berhasil didaftarkan dengan bukti persetujuan UU PDP.",
      });
      await loadKaderData();
      if (json.data?.id) {
        setSelectedChildId(json.data.id);
      }
    } catch {
      setFeedback({
        type: "error",
        text: "Gangguan jaringan saat mendaftarkan balita baru.",
      });
    } finally {
      setIsCreatingChild(false);
    }
  };

  // Hitungan item antrean pending/failed dan synced
  const pendingCount = offlineQueue.filter((i) => i.status !== "synced").length;
  const syncedCount = offlineQueue.filter((i) => i.status === "synced").length;

  return (
    <div className="space-y-6">
      {/* Header & Toggle Mode Offline */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
            Single Point of Entry • Panel Kader
          </p>
          <h1 className="kila-display text-3xl sm:text-4xl font-extrabold text-[#24151C] mt-1">
            Sekali Catat Penimbangan
          </h1>
          <p className="text-xs sm:text-sm text-[#543D48] mt-1">
            Catat BB, TB, LiLA, Lingkar Kepala, dan imunisasi satu kali — Z-score
            WHO dihitung otomatis di server dan mendukung draf offline.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSimulateOffline((v) => !v)}
            className={`px-4 py-2.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 ${
              simulateOffline || !isOnline
                ? "bg-[#FCE8EE] text-[#A8244B] border border-[#E5B8C6]"
                : "neu-btn text-[#146E4B]"
            }`}
          >
            {simulateOffline || !isOnline ? (
              <>
                <CloudOff className="w-3.5 h-3.5" />
                <span>Mode Offline Aktif</span>
              </>
            ) : (
              <>
                <Wifi className="w-3.5 h-3.5" />
                <span>Online (Simulasi Offline)</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowAddChild(true)}
            className="neu-btn-primary px-4 py-2.5 rounded-full text-xs font-bold text-white inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Balita Baru</span>
          </button>
        </div>
      </section>

      {/* Umpan Balik Aksi */}
      {feedback && (
        <div
          role="status"
          className={`p-3.5 rounded-2xl text-xs font-semibold ${
            feedback.type === "error"
              ? "bg-[#FCE8EE] text-[#A8244B]"
              : feedback.type === "info"
                ? "bg-[#F2DCE4] text-[#8C1D42]"
                : "bg-[#E3F5EC] text-[#146E4B]"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="p-3.5 rounded-2xl bg-[#FCE8EE] text-[#A8244B] text-xs font-semibold"
        >
          {errorMsg}
        </div>
      )}

      {/* Grid Utama: Daftar Balita (kiri) + Form Sekali Catat (kanan) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Panel Kiri: Pencarian & Daftar Balita */}
        <section className="lg:col-span-4 neu-surface rounded-[28px] p-5 space-y-4">
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama balita / kode KMS..."
              aria-label="Cari balita"
              className="w-full neu-inset rounded-full px-4 py-2.5 pr-9 text-xs font-semibold outline-none"
            />
            <Search className="w-3.5 h-3.5 text-[#6B535E] absolute right-3.5 top-1/2 -translate-y-1/2" />
          </div>

          {isLoading ? (
            <p className="text-xs text-[#6B535E]">Memuat daftar balita...</p>
          ) : filteredChildren.length === 0 ? (
            <p className="text-xs text-[#543D48]">
              Tidak ada balita yang cocok di Posyandu ini.
            </p>
          ) : (
            <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
              {filteredChildren.map((child) => {
                const isSelected = child.id === activeChild?.id;
                return (
                  <button
                    key={child.id}
                    type="button"
                    onClick={() => handleSelectChild(child)}
                    className={`w-full text-left p-3.5 rounded-2xl transition-all ${
                      isSelected
                        ? "neu-btn-primary text-white"
                        : "neu-inset text-[#24151C] hover:bg-[#EFE2E7]"
                    }`}
                  >
                    <p className="text-xs font-extrabold">{child.fullName}</p>
                    <p
                      className={`text-[11px] mt-0.5 tabular-nums ${
                        isSelected ? "text-white/90" : "text-[#6B535E]"
                      }`}
                    >
                      {child.kmsCode} • {child.gender === "L" ? "Laki-laki" : "Perempuan"} • Wali:{" "}
                      {child.guardianName}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Panel Kanan: Form Input Antropometri + Pratinjau WHO */}
        <section className="lg:col-span-8 neu-surface rounded-[28px] p-6 space-y-5">
          {!activeChild ? (
            <p className="text-xs text-[#543D48]">
              Pilih balita di sebelah kiri atau tambahkan balita baru terlebih dahulu.
            </p>
          ) : (
            <form onSubmit={handleSubmitVisit} className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E5D2DA]">
                <div>
                  <p className="text-[11px] font-bold uppercase text-[#B53D65]">
                    Balita Terpilih ({activeChild.kmsCode})
                  </p>
                  <h2 className="kila-heading text-xl font-extrabold text-[#24151C]">
                    {activeChild.fullName}
                  </h2>
                </div>
                <StatusBadge status={previewAssessment.overallStatus} />
              </div>

              {/* Input Stepper Besar Ramah Kader Senior */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    label: "Usia (bulan)",
                    value: ageMonths,
                    step: 1,
                    min: 0,
                    max: 60,
                    onChange: setAgeMonths,
                  },
                  {
                    label: "Berat Badan (kg)",
                    value: weightKg,
                    step: 0.1,
                    min: 1.5,
                    max: 35,
                    onChange: (v: number) => setWeightKg(Number(v.toFixed(1))),
                  },
                  {
                    label: "Tinggi / Panjang Badan (cm)",
                    value: heightCm,
                    step: 0.5,
                    min: 40,
                    max: 130,
                    onChange: (v: number) => setHeightCm(Number(v.toFixed(1))),
                  },
                  {
                    label: "LiLA (cm)",
                    value: muacCm,
                    step: 0.1,
                    min: 8,
                    max: 28,
                    onChange: (v: number) => setMuacCm(Number(v.toFixed(1))),
                  },
                  {
                    label: "Lingkar Kepala (cm)",
                    value: headCircCm,
                    step: 0.1,
                    min: 25,
                    max: 65,
                    onChange: (v: number) => setHeadCircCm(Number(v.toFixed(1))),
                  },
                ].map((field) => (
                  <div key={field.label} className="neu-inset rounded-2xl p-3.5 space-y-2">
                    <span className="text-xs font-bold text-[#24151C] block">
                      {field.label}
                    </span>
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          field.onChange(Math.max(field.min, field.value - field.step))
                        }
                        className="neu-btn w-10 h-10 rounded-xl text-base font-extrabold text-[#B53D65]"
                        aria-label={`Kurangi ${field.label}`}
                      >
                        −
                      </button>
                      <input
                        type="number"
                        step={field.step}
                        min={field.min}
                        max={field.max}
                        value={field.value}
                        onChange={(e) => {
                          const num = Number(e.target.value);
                          if (Number.isFinite(num)) field.onChange(num);
                        }}
                        className="w-24 text-center bg-transparent text-lg font-extrabold text-[#24151C] outline-none tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          field.onChange(Math.min(field.max, field.value + field.step))
                        }
                        className="neu-btn w-10 h-10 rounded-xl text-base font-extrabold text-[#B53D65]"
                        aria-label={`Tambah ${field.label}`}
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pratinjau Z-Score WHO Deterministik (Bukan AI) */}
              <div className="neu-inset rounded-2xl p-4 space-y-2 text-xs">
                <p className="font-extrabold text-[#B53D65]">
                  Pratinjau Skrining Antropometri WHO (Deterministik — Bukan AI)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-bold tabular-nums text-[#24151C]">
                  <p>
                    BB/U: {previewAssessment.labelBBU} ({formatZScore(previewAssessment.zBBU)})
                  </p>
                  <p>
                    TB/U: {previewAssessment.labelTBU} ({formatZScore(previewAssessment.zTBU)})
                  </p>
                  <p>
                    BB/TB: {previewAssessment.labelBBTB} ({formatZScore(previewAssessment.zBBTB)})
                  </p>
                </div>
                <p className="text-[11px] text-[#6B535E] flex items-start gap-1.5 pt-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#B53D65] shrink-0 mt-0.5" />
                  <span>
                    Indikasi skrining awal mengacu Permenkes RI No. 2/2020 (bukan
                    diagnosis klinis final). Nilai Z-score akan dihitung ulang di
                    server saat disimpan.
                  </span>
                </p>
              </div>

              {/* Pilihan Imunisasi / Vitamin yang Diberikan */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#24151C]">
                  Imunisasi / Suplemen Diberikan (otomatis kurangi stok Posyandu)
                </p>
                {stockOptions.length === 0 ? (
                  <p className="text-[11px] text-[#6B535E]">
                    Belum ada stok aktif tercatat di Posyandu ini.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {stockOptions.map((stk) => {
                      const active = selectedGiven.includes(stk.masterStock.name);
                      return (
                        <button
                          key={stk.id}
                          type="button"
                          disabled={stk.quantity <= 0}
                          onClick={() => toggleGivenItem(stk.masterStock.name)}
                          className={`px-3 py-2 rounded-xl text-xs font-bold tabular-nums disabled:opacity-40 ${
                            active
                              ? "neu-btn-primary text-white"
                              : "neu-btn text-[#543D48]"
                          }`}
                        >
                          {stk.masterStock.name} ({stk.quantity})
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Catatan Kunjungan */}
              <div>
                <label
                  htmlFor="visit-notes"
                  className="block text-xs font-bold text-[#24151C] mb-1.5"
                >
                  Catatan Tambahan (Opsional)
                </label>
                <input
                  id="visit-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Nafsu makan baik, edukasi protein hewani lokal"
                  className="w-full neu-inset rounded-2xl px-4 py-3 text-xs font-semibold outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isSavingVisit}
                className="w-full neu-btn-primary py-3.5 rounded-2xl text-sm font-bold text-white disabled:opacity-60"
              >
                {isSavingVisit
                  ? "Menyimpan..."
                  : simulateOffline || !isOnline
                    ? "Simpan ke Antrean Offline Lokal"
                    : "Simpan Kunjungan ke Server"}
              </button>
            </form>
          )}
        </section>
      </div>

      {/* Antrean Sinkronisasi Offline + Peringatan Perangkat Bersama (ADR-006 & UU PDP) */}
      <section className="neu-surface rounded-[28px] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="kila-heading text-lg font-extrabold text-[#24151C]">
              Antrean Sinkronisasi Offline (Perangkat Lokal)
            </h2>
            <p className="text-xs text-[#543D48] tabular-nums">
              {pendingCount} menunggu sinkronisasi • {syncedCount} sudah tersinkron
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {syncedCount > 0 && (
              <button
                type="button"
                onClick={handleClearSynced}
                className="neu-btn px-4 py-2 rounded-full text-xs font-bold text-[#543D48] inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Bersihkan yang Tersinkron</span>
              </button>
            )}
            <button
              type="button"
              disabled={isSyncing || pendingCount === 0}
              onClick={handleSyncOfflineQueue}
              className="neu-btn-primary px-4 py-2 rounded-full text-xs font-bold text-white inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin" : ""}`} />
              <span>{isSyncing ? "Menyinkronkan..." : "Sinkronkan Ulang"}</span>
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-[#FCE8EE] p-3.5 flex items-start gap-2.5 text-xs text-[#8C1D42]">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Peringatan Perangkat Bersama (UU PDP):</strong> Draf offline
            disimpan terisolasi di browser perangkat ini. Segera sinkronkan saat
            online dan bersihkan draf tersinkronisasi sebelum berpindah pengguna
            atau keluar akun.
          </p>
        </div>

        {offlineQueue.length === 0 ? (
          <p className="text-xs text-[#6B535E]">
            Tidak ada draf kunjungan offline di perangkat ini.
          </p>
        ) : (
          <div className="space-y-2">
            {offlineQueue.map((item) => (
              <div
                key={item.clientMutationId}
                className="neu-inset rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <p className="font-extrabold text-[#24151C]">
                    {item.childMaskedName} • BB {formatIdNumber(item.payload.weightKg)} kg • TB{" "}
                    {formatIdNumber(item.payload.heightCm)} cm
                  </p>
                  {item.lastError && (
                    <p className="text-[11px] text-[#A8244B] mt-0.5">
                      Gagal: {item.lastError}
                    </p>
                  )}
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 ${
                    item.status === "synced"
                      ? "bg-[#E3F5EC] text-[#146E4B]"
                      : item.status === "failed"
                        ? "bg-[#FCE8EE] text-[#A8244B]"
                        : "bg-[#F2DCE4] text-[#8C1D42]"
                  }`}
                >
                  {item.status === "synced" && <CheckCircle2 className="w-3 h-3" />}
                  {item.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Modal Tambah Balita Baru (Wajib Persetujuan Eksplisit UU PDP) */}
      {showAddChild && (
        <div
          className="fixed inset-0 z-50 bg-[#24151C]/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowAddChild(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-add-child"
            className="neu-surface rounded-[28px] max-w-md w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3
                id="modal-add-child"
                className="kila-heading text-xl font-extrabold text-[#24151C]"
              >
                Tambah Balita Baru
              </h3>
              <button
                type="button"
                onClick={() => setShowAddChild(false)}
                className="neu-btn p-2 rounded-full"
                aria-label="Tutup modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateChild} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold mb-1">Nama Lengkap Balita</label>
                <input
                  type="text"
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  className="w-full neu-inset rounded-2xl px-4 py-2.5 text-xs font-semibold outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">Jenis Kelamin</label>
                  <select
                    value={newGender}
                    onChange={(e) => setNewGender(e.target.value as "L" | "P")}
                    className="w-full neu-inset rounded-2xl px-3 py-2.5 text-xs font-bold outline-none"
                  >
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Tanggal Lahir</label>
                  <input
                    type="date"
                    value={newBirthDate}
                    onChange={(e) => setNewBirthDate(e.target.value)}
                    className="w-full neu-inset rounded-2xl px-3 py-2.5 text-xs font-semibold outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Nama Orang Tua / Wali</label>
                <input
                  type="text"
                  value={newGuardianName}
                  onChange={(e) => setNewGuardianName(e.target.value)}
                  className="w-full neu-inset rounded-2xl px-4 py-2.5 text-xs font-semibold outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  Nomor Telepon / WhatsApp Wali (untuk KMS OTP)
                </label>
                <input
                  type="tel"
                  value={newGuardianPhone}
                  onChange={(e) => setNewGuardianPhone(e.target.value)}
                  placeholder="0812xxxxxxxx"
                  className="w-full neu-inset rounded-2xl px-4 py-2.5 text-xs font-semibold outline-none tabular-nums"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Riwayat Alergi (Opsional)</label>
                <input
                  type="text"
                  value={newAllergies}
                  onChange={(e) => setNewAllergies(e.target.value)}
                  className="w-full neu-inset rounded-2xl px-4 py-2.5 text-xs font-semibold outline-none"
                />
              </div>

              <label className="flex items-start gap-2.5 p-3 rounded-2xl bg-[#F2DCE4] text-[11px] text-[#8C1D42] cursor-pointer">
                <input
                  type="checkbox"
                  checked={newConsent}
                  onChange={(e) => setNewConsent(e.target.checked)}
                  className="mt-0.5 accent-[#B53D65]"
                  required
                />
                <span>
                  <strong>Persetujuan Eksplisit UU PDP No. 27/2022:</strong> Orang
                  tua/wali menyetujui pencatatan data kesehatan anak untuk layanan
                  Posyandu &amp; KMS Digital tersamarkan.
                </span>
              </label>

              <button
                type="submit"
                disabled={isCreatingChild || !newConsent}
                className="w-full neu-btn-primary py-3 rounded-2xl text-xs font-bold text-white disabled:opacity-50"
              >
                {isCreatingChild ? "Menyimpan..." : "Simpan Data Balita"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
