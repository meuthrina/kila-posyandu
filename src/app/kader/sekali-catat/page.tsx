"use client";

import React, { useMemo, useState } from "react";
import {
  Minus,
  Plus,
  RefreshCw,
  Save,
  Search,
  UserPlus,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { useKila } from "@/context/KilaContext";
import type { ChildRecord, MasterStockItem } from "@/data/mockKila";
import {
  computeWhoAssessment,
  formatIdNumber,
  formatZScore,
  type ChildGender,
  type WhoStandardsConfig,
} from "@/lib/whoCalculator";
import StatusBadge from "@/components/StatusBadge";

interface MeasurementFormProps {
  selectedChild: ChildRecord;
  masterStockCatalog: MasterStockItem[];
  whoStandards: WhoStandardsConfig;
  isOffline: boolean;
  offlineDraftCount: number;
  lastDraftTime: string;
  onSaveMeasurement: (payload: {
    childId: string;
    date: string;
    bb: number;
    tb: number;
    lila: number;
    lk: number;
    given: string[];
  }) => void;
  headerSlot: React.ReactNode;
}

function SekaliCatatMeasurementPanel({
  selectedChild,
  masterStockCatalog,
  whoStandards,
  isOffline,
  offlineDraftCount,
  lastDraftTime,
  onSaveMeasurement,
  headerSlot,
}: MeasurementFormProps) {
  const latestVisit = selectedChild.visits[0];

  const [measureDate, setMeasureDate] = useState<string>("7 November 2026");
  const [bb, setBb] = useState<number>(latestVisit?.bb ?? 9.5);
  const [tb, setTb] = useState<number>(latestVisit?.tb ?? 75.0);
  const [lila, setLila] = useState<number>(latestVisit?.lila ?? 14.0);
  const [lk, setLk] = useState<number>(latestVisit?.lk ?? 45.5);
  const [givenItems, setGivenItems] = useState<string[]>(
    latestVisit?.given ?? []
  );

  const liveAssessment = useMemo(
    () =>
      computeWhoAssessment({
        ageMonths: selectedChild.ageMonths,
        gender: selectedChild.gender,
        bb,
        tb,
        standards: whoStandards,
      }),
    [selectedChild.ageMonths, selectedChild.gender, bb, tb, whoStandards]
  );

  const adjustVal = (
    setter: React.Dispatch<React.SetStateAction<number>>,
    delta: number,
    min: number,
    max: number
  ) => {
    setter((prev) => {
      const next = Number((Number(prev) + delta).toFixed(1));
      return Math.max(min, Math.min(max, next));
    });
  };

  const toggleGiven = (name: string) => {
    setGivenItems((prev) =>
      prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
      <div className="lg:col-span-8 neu-surface rounded-[28px] p-6 sm:p-7 space-y-6">
        {headerSlot}

        {/* 2. Stepper Antropometri Ramah Kader Senior */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="kila-heading text-lg font-extrabold text-[#24151C]">
              2. Pengukuran Antropometri
            </h2>
            <div className="flex items-center gap-2 text-xs">
              <label
                htmlFor="measure-date-input"
                className="font-bold text-[#6B535E]"
              >
                Tanggal Ukur:
              </label>
              <input
                id="measure-date-input"
                type="text"
                value={measureDate}
                onChange={(e) => setMeasureDate(e.target.value)}
                className="neu-inset rounded-xl px-3 py-1.5 text-xs font-bold text-[#24151C] outline-none w-36"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              {
                label: "Berat Badan (BB)",
                value: bb,
                setter: setBb,
                unit: "kg",
                min: 2,
                max: 30,
              },
              {
                label: "Tinggi Badan (TB)",
                value: tb,
                setter: setTb,
                unit: "cm",
                min: 45,
                max: 120,
              },
              {
                label: "LiLA",
                value: lila,
                setter: setLila,
                unit: "cm",
                min: 8,
                max: 25,
              },
              {
                label: "Lingkar Kepala",
                value: lk,
                setter: setLk,
                unit: "cm",
                min: 30,
                max: 60,
              },
            ].map((f) => (
              <div
                key={f.label}
                className="neu-surface-sm rounded-3xl p-4 space-y-3"
              >
                <p className="text-xs font-bold text-[#543D48]">{f.label}</p>
                <div className="neu-inset rounded-2xl py-3 px-4 text-center">
                  <span className="text-2xl font-extrabold text-[#24151C] tabular-nums">
                    {formatIdNumber(f.value)}
                  </span>
                  <span className="text-xs font-bold text-[#6B535E] ml-1.5">
                    {f.unit}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    aria-label={`Kurangi ${f.label}`}
                    onClick={() => adjustVal(f.setter, -0.1, f.min, f.max)}
                    className="neu-btn h-11 rounded-2xl flex items-center justify-center text-[#24151C]"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Tambah ${f.label}`}
                    onClick={() => adjustVal(f.setter, 0.1, f.min, f.max)}
                    className="neu-btn h-11 rounded-2xl flex items-center justify-center text-[#B53D65]"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 3. Imunisasi & Vitamin dari Master Katalog */}
        <div>
          <h2 className="kila-heading text-lg font-extrabold text-[#24151C] mb-2">
            3. Imunisasi &amp; Vitamin Diberikan
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {masterStockCatalog.map((item) => {
              const checked = givenItems.includes(item.name);
              return (
                <label
                  key={item.id}
                  className={`flex items-center gap-2.5 p-3.5 rounded-2xl cursor-pointer text-xs font-bold transition-all ${
                    checked
                      ? "bg-[#F2DCE4] text-[#9E2B52] border border-[#E6B8C8]"
                      : "neu-inset text-[#543D48]"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleGiven(item.name)}
                    className="w-4 h-4 accent-[#B53D65]"
                  />
                  <span>{item.name}</span>
                </label>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            onSaveMeasurement({
              childId: selectedChild.id,
              date: measureDate,
              bb,
              tb,
              lila,
              lk,
              given: givenItems,
            })
          }
          className="w-full neu-btn-primary py-4 px-6 rounded-2xl text-sm font-bold text-white flex items-center justify-center gap-2"
        >
          <Save className="w-5 h-5" />
          <span>
            {isOffline
              ? "Simpan ke Draf Offline Perangkat"
              : "Simpan Sekali Catat (Update KMS & Rekap Otomatis)"}
          </span>
        </button>

        <p className="text-[11px] text-center text-[#6B535E] tabular-nums">
          Draf terakhir: {lastDraftTime} • {offlineDraftCount} catatan menunggu
          sinkronisasi
        </p>
      </div>

      {/* Right Sticky Preview Z-Score WHO */}
      <div className="lg:col-span-4 lg:sticky lg:top-24">
        <div className="neu-surface rounded-[28px] p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="kila-heading text-base font-extrabold text-[#24151C]">
              Pratinjau Z-Score WHO
            </h2>
            <StatusBadge status={liveAssessment.overallStatus} />
          </div>

          <div className="space-y-3">
            {[
              {
                code: "BB/U",
                label: liveAssessment.labelBBU,
                z: liveAssessment.zBBU,
              },
              {
                code: "TB/U",
                label: liveAssessment.labelTBU,
                z: liveAssessment.zTBU,
              },
              {
                code: "BB/TB",
                label: liveAssessment.labelBBTB,
                z: liveAssessment.zBBTB,
              },
            ].map((row) => (
              <div
                key={row.code}
                className="neu-inset rounded-2xl p-3.5 flex items-center justify-between gap-2"
              >
                <div>
                  <p className="text-xs font-extrabold text-[#24151C]">
                    {row.code}
                  </p>
                  <p className="text-[11px] text-[#543D48] mt-0.5">
                    {row.label}
                  </p>
                </div>
                <span
                  className={`text-xs font-extrabold tabular-nums ${
                    row.z < whoStandards.riskCutoff
                      ? "text-[#A8244B]"
                      : "text-[#146E4B]"
                  }`}
                >
                  {formatZScore(row.z)}
                </span>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-[#6B535E] leading-relaxed">
            {whoStandards.clinicalDisclaimer}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function KaderSekaliCatatPage() {
  const {
    currentUser,
    childrenData,
    activeChildId,
    setActiveChildId,
    masterStockCatalog,
    whoStandards,
    isOffline,
    setIsOffline,
    offlineDrafts,
    lastDraftTime,
    saveSekaliCatat,
    syncOfflineDrafts,
    addChild,
  } = useKila();

  const posyanduId = currentUser?.posyanduId ?? "pos-melati-04";
  const posyanduName = currentUser?.posyanduName ?? "Posyandu Melati RW 04";

  const scopedChildren = useMemo(
    () => childrenData.filter((c) => c.posyanduId === posyanduId),
    [childrenData, posyanduId]
  );

  const selectedChild =
    scopedChildren.find((c) => c.id === activeChildId) ??
    scopedChildren[0] ??
    childrenData[0];

  const [filterText, setFilterText] = useState<string>("");

  // Modal Tambah Balita Baru
  const [addChildOpen, setAddChildOpen] = useState<boolean>(false);
  const [childFullName, setChildFullName] = useState<string>("");
  const [childGender, setChildGender] = useState<ChildGender>("Laki-laki");
  const [childAgeMonths, setChildAgeMonths] = useState<number>(6);
  const [childDob, setChildDob] = useState<string>("15 Juni 2026");
  const [parentName, setParentName] = useState<string>("");
  const [parentPhone, setParentPhone] = useState<string>("");
  const [addressRtRw, setAddressRtRw] = useState<string>("RT 01 / RW 04");
  const [consentPdp, setConsentPdp] = useState<boolean>(false);

  const filteredChildren = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return scopedChildren;
    return scopedChildren.filter(
      (c) =>
        c.id.toLowerCase().includes(q) ||
        c.maskedName.toLowerCase().includes(q) ||
        c.parentName.toLowerCase().includes(q) ||
        c.phone.includes(q)
    );
  }, [scopedChildren, filterText]);

  const handleCreateChild = (e: React.FormEvent) => {
    e.preventDefault();
    if (!consentPdp) return;
    addChild({
      posyanduId,
      fullName: childFullName,
      gender: childGender,
      ageMonths: Number(childAgeMonths),
      dob: childDob,
      parentName,
      phone: parentPhone,
      addressRtRw,
    });
    setAddChildOpen(false);
    setChildFullName("");
    setParentName("");
    setParentPhone("");
    setConsentPdp(false);
  };

  const childSelectorHeader = (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="kila-heading text-lg font-extrabold text-[#24151C]">
          1. Pilih / Tambah Balita
        </h2>
        <button
          type="button"
          onClick={() => setAddChildOpen(true)}
          className="neu-btn-primary px-4 py-2 rounded-full text-xs font-bold text-white inline-flex items-center gap-1.5"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>+ Tambah Balita Baru</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="sm:col-span-5 relative">
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter nama / ID / ibu / HP..."
            className="w-full neu-inset rounded-2xl px-4 py-3 pr-9 text-xs font-semibold text-[#24151C] outline-none"
          />
          <Search className="w-3.5 h-3.5 text-[#6B535E] absolute right-3.5 top-1/2 -translate-y-1/2" />
        </div>

        <div className="sm:col-span-7">
          <select
            aria-label="Dropdown pilih balita terdaftar"
            value={selectedChild?.id ?? ""}
            onChange={(e) => setActiveChildId(e.target.value)}
            className="w-full neu-inset rounded-2xl px-4 py-3 text-xs font-bold text-[#24151C] outline-none"
          >
            {filteredChildren.length === 0 ? (
              <option value={selectedChild?.id ?? ""}>
                Tidak ada balita cocok dengan filter
              </option>
            ) : (
              filteredChildren.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id} — {c.maskedName} ({c.ageMonths} Bln • {c.parentName})
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      {selectedChild && (
        <div className="neu-inset rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div>
            <p className="font-extrabold text-[#24151C] tabular-nums">
              {selectedChild.maskedName} ({selectedChild.ageMonths} Bulan •{" "}
              {selectedChild.gender})
            </p>
            <p className="text-[#543D48] mt-0.5 tabular-nums">
              Orang Tua: {selectedChild.parentName} ({selectedChild.phone}) •{" "}
              {selectedChild.addressRtRw}
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#F9F0F3] font-bold text-[#B53D65] tabular-nums">
            {selectedChild.id}
          </span>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
            Menu Kader • {posyanduName}
          </p>
          <h1 className="kila-display text-3xl sm:text-4xl font-extrabold text-[#24151C] mt-1">
            Sekali Catat (Quick-Record)
          </h1>
          <p className="text-sm text-[#543D48] mt-1">
            Pilih balita terdaftar atau daftarkan balita baru, lalu catat hasil
            ukur dalam satu layar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!isOffline && offlineDrafts.length > 0 && (
            <button
              type="button"
              onClick={syncOfflineDrafts}
              className="neu-btn-primary px-4 py-2.5 rounded-full text-xs font-bold text-white inline-flex items-center gap-1.5 tabular-nums"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Sinkronkan Draf ({offlineDrafts.length})</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsOffline((v) => !v)}
            className={`px-4 py-2.5 rounded-full text-xs font-bold inline-flex items-center gap-2 border ${
              isOffline
                ? "bg-[#FDF3E3] text-[#8F5300] border-[#F3DBB2]"
                : "bg-[#E6F6EF] text-[#146E4B] border-[#C5EAD9]"
            }`}
          >
            {isOffline ? (
              <WifiOff className="w-3.5 h-3.5" />
            ) : (
              <Wifi className="w-3.5 h-3.5" />
            )}
            <span>
              {isOffline
                ? "Mode Offline Aktif"
                : "Online • Simulasi Offline"}
            </span>
          </button>
        </div>
      </section>

      {selectedChild && (
        <SekaliCatatMeasurementPanel
          key={`${selectedChild.id}-${selectedChild.visits[0]?.id ?? "init"}`}
          selectedChild={selectedChild}
          masterStockCatalog={masterStockCatalog}
          whoStandards={whoStandards}
          isOffline={isOffline}
          offlineDraftCount={offlineDrafts.length}
          lastDraftTime={lastDraftTime}
          onSaveMeasurement={saveSekaliCatat}
          headerSlot={childSelectorHeader}
        />
      )}

      {/* Modal Tambah Balita Baru dengan Persetujuan Eksplisit UU PDP */}
      {addChildOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#24151C]/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setAddChildOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-child-modal-title"
            className="neu-surface rounded-[28px] max-w-md w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3
                id="add-child-modal-title"
                className="kila-heading text-lg font-extrabold text-[#24151C]"
              >
                Tambah Balita Baru
              </h3>
              <button
                type="button"
                onClick={() => setAddChildOpen(false)}
                aria-label="Tutup form tambah balita"
                className="neu-btn p-2 rounded-full"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateChild} className="space-y-3.5 text-sm">
              <div>
                <label className="block text-xs font-bold text-[#24151C] mb-1">
                  Nama Lengkap Anak (Disamarkan Otomatis di KMS)
                </label>
                <input
                  type="text"
                  value={childFullName}
                  onChange={(e) => setChildFullName(e.target.value)}
                  placeholder="Contoh: Arka Pratama"
                  className="w-full neu-inset rounded-2xl px-4 py-2.5 text-sm outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#24151C] mb-1">
                    Jenis Kelamin
                  </label>
                  <select
                    value={childGender}
                    onChange={(e) =>
                      setChildGender(e.target.value as ChildGender)
                    }
                    className="w-full neu-inset rounded-2xl px-3 py-2.5 text-sm outline-none"
                  >
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#24151C] mb-1">
                    Umur (Bulan)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    value={childAgeMonths}
                    onChange={(e) => setChildAgeMonths(Number(e.target.value))}
                    className="w-full neu-inset rounded-2xl px-4 py-2.5 text-sm outline-none tabular-nums"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#24151C] mb-1">
                  Tanggal Lahir
                </label>
                <input
                  type="text"
                  value={childDob}
                  onChange={(e) => setChildDob(e.target.value)}
                  placeholder="Contoh: 15 Juni 2026"
                  className="w-full neu-inset rounded-2xl px-4 py-2.5 text-sm outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#24151C] mb-1">
                    Nama Ibu / Wali
                  </label>
                  <input
                    type="text"
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    placeholder="Contoh: Ibu Nisa"
                    className="w-full neu-inset rounded-2xl px-3.5 py-2.5 text-sm outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#24151C] mb-1">
                    Alamat RT / RW
                  </label>
                  <input
                    type="text"
                    value={addressRtRw}
                    onChange={(e) => setAddressRtRw(e.target.value)}
                    className="w-full neu-inset rounded-2xl px-3.5 py-2.5 text-sm outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#24151C] mb-1">
                  No. Telepon / WA Orang Tua (Untuk OTP Cek KMS)
                </label>
                <input
                  type="tel"
                  value={parentPhone}
                  onChange={(e) => setParentPhone(e.target.value)}
                  placeholder="0812xxxxxxxx"
                  className="w-full neu-inset rounded-2xl px-4 py-2.5 text-sm outline-none tabular-nums"
                  required
                />
              </div>

              <label className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-[#F2DCE4] text-xs text-[#8C1D42] cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentPdp}
                  onChange={(e) => setConsentPdp(e.target.checked)}
                  className="mt-0.5 accent-[#B53D65]"
                  required
                />
                <span>
                  <strong>
                    Persetujuan Eksplisit Orang Tua (UU PDP Pasal 20):
                  </strong>{" "}
                  Orang tua/wali menyetujui pencatatan tumbuh kembang anak dan
                  akses KMS Digital berbasis OTP.
                </span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddChildOpen(false)}
                  className="neu-btn px-4 py-2.5 rounded-full text-xs font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="neu-btn-primary px-5 py-2.5 rounded-full text-xs font-bold text-white"
                >
                  Simpan Balita
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
