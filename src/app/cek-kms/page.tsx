/**
 * Halaman KMS Digital Publik (`/cek-kms`) terhubung ke `POST /api/public/kms/request-otp`
 * dan `POST /api/public/kms/verify-otp` (mode demo OTP server-side, tanpa generate OTP di klien).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2B & 3.5),
 *        docs/context/audit-etika-AI.md (R1 disclaimer WHO non-AI, R3 masking & anti-enumeration),
 *        docs/context/changelog-keputusan.md (ADR-005).
 */

"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Calendar as CalendarIcon,
  CircleDashed,
  Lock,
  Phone,
  Ruler,
  Scale,
  ShieldCheck,
  Syringe,
} from "lucide-react";
import type { ChildRecord, ChildVisitRecord } from "@/data/mockKila";
import {
  formatIdNumber,
  formatZScore,
  type NutritionalOverallStatus,
} from "@/lib/whoCalculator";
import StatusBadge from "@/components/StatusBadge";
import WhoGrowthChartSvg, {
  type WhoChartTab,
} from "@/components/WhoGrowthChartSvg";

// Daftar tab kurva pertumbuhan standar WHO
const CHART_TABS: WhoChartTab[] = ["BB/U", "TB/U", "BB/TB"];

// Struktur kunjungan balita yang dikembalikan oleh POST /api/public/kms/verify-otp
interface VerifiedKmsVisit {
  id: string;
  visitDate: string;
  ageMonths: number;
  weightKg: number;
  heightCm: number;
  headCircCm: number | null;
  muacCm: number | null;
  zBbu: number;
  zTbu: number;
  zBbtb: number;
  statusBbu: string;
  statusTbu: string;
  statusBbtb: string;
  whoVersion: string;
  givenItems: string[];
}

// Struktur balita tersamarkan yang dikembalikan oleh POST /api/public/kms/verify-otp (tanpa fullName)
interface VerifiedKmsChild {
  id: string;
  kmsCode: string;
  maskedName: string;
  gender: "L" | "P";
  birthDate: string;
  guardianPhoneLast4: string;
  allergies: string | null;
  posyandu: {
    id: string;
    name: string;
    kelurahan: string;
    city: string;
  };
  visits: VerifiedKmsVisit[];
}

// Menentukan ringkasan status skrining deterministik dari nilai Z-score server
function deriveOverallStatus(visit: VerifiedKmsVisit): NutritionalOverallStatus {
  if (visit.zTbu < -2.0 || visit.zBbu < -3.0) {
    return "Risiko pendek";
  }
  if (visit.zBbu < -1.5 || visit.zBbtb < -1.5 || visit.zTbu < -1.5 || visit.zBbtb > 2.0) {
    return "Perlu pantau";
  }
  return "Normal";
}

// Memformat tanggal ISO menjadi tanggal panjang Indonesia
function formatFullIdDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// Memformat tanggal ISO menjadi tanggal singkat Indonesia untuk label grafik
function formatShortIdDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// Mengubah payload balita terverifikasi dari API menjadi bentuk yang diterima WhoGrowthChartSvg
function mapToChartChild(child: VerifiedKmsChild): ChildRecord {
  const mappedVisits: ChildVisitRecord[] = child.visits.map((v) => ({
    id: v.id,
    date: formatFullIdDate(v.visitDate),
    shortDate: formatShortIdDate(v.visitDate),
    ageMonths: v.ageMonths,
    bb: v.weightKg,
    tb: v.heightCm,
    lila: v.muacCm ?? 0,
    lk: v.headCircCm ?? 0,
    given: v.givenItems,
    status: deriveOverallStatus(v),
  }));

  return {
    id: child.id,
    posyanduId: child.posyandu.id,
    maskedName: child.maskedName,
    parentName: `Wali (****${child.guardianPhoneLast4})`,
    gender: child.gender === "L" ? "Laki-laki" : "Perempuan",
    ageMonths: child.visits[0]?.ageMonths ?? 0,
    dob: formatFullIdDate(child.birthDate),
    phone: "",
    addressRtRw: child.posyandu.kelurahan,
    nextControl: "Sesuai jadwal Posyandu",
    allergies: child.allergies ?? "Tidak ada catatan alergi.",
    referred: false,
    visits: mappedVisits,
  };
}

// Memformat hitung mundur detik menjadi MM:SS
function formatCountdown(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

// Komponen halaman KMS Digital Publik dengan alur OTP server-side
export default function CekKmsPage() {
  // State tahapan alur OTP: input nomor -> input kode -> terverifikasi
  const [otpStep, setOtpStep] = useState<"phone" | "otp" | "verified">("phone");
  const [phoneInput, setPhoneInput] = useState<string>("");
  const [otpInput, setOtpInput] = useState<string>("");
  // State pesan respons server, kode demo (hanya bila server mengembalikannya), error, dan loading
  const [infoMessage, setInfoMessage] = useState<string>("");
  const [serverDemoOtp, setServerDemoOtp] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [countdown, setCountdown] = useState<number>(0);

  // State hasil KMS terverifikasi dari server (identitas tersamarkan + disclaimer wajib)
  const [verifiedChildren, setVerifiedChildren] = useState<VerifiedKmsChild[]>([]);
  const [disclaimerText, setDisclaimerText] = useState<string>("");
  const [activeChildId, setActiveChildId] = useState<string>("");
  const [chartTab, setChartTab] = useState<WhoChartTab>("BB/U");
  const [selectedVisitId, setSelectedVisitId] = useState<string>("");

  // Timer hitung mundur masa berlaku OTP dari server
  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => setCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  // Balita aktif yang sedang dilihat pada tampilan KMS terverifikasi
  const activeChild = useMemo(
    () =>
      verifiedChildren.find((c) => c.id === activeChildId) ??
      verifiedChildren[0] ??
      null,
    [verifiedChildren, activeChildId]
  );

  // Representasi data anak untuk komponen grafik kurva WHO
  const chartChild = useMemo(
    () => (activeChild ? mapToChartChild(activeChild) : null),
    [activeChild]
  );

  // Mengirim permintaan OTP 6 digit ke server (POST /api/public/kms/request-otp)
  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError("");
    setInfoMessage("");
    setServerDemoOtp(null);
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/public/kms/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phoneInput.trim() }),
      });

      const json = (await res.json().catch(() => ({}))) as {
        message?: string;
        expiresInSeconds?: number;
        demoOtp?: string;
        error?: string;
      };

      if (!res.ok) {
        setOtpError(
          json.error ??
            (res.status === 429
              ? "Terlalu banyak permintaan OTP. Silakan tunggu beberapa menit."
              : "Gagal meminta kode OTP. Periksa format nomor telepon Anda.")
        );
        return;
      }

      setInfoMessage(
        json.message ??
          "Kode OTP 6 digit telah disiapkan dan berlaku selama 5 menit."
      );
      setServerDemoOtp(typeof json.demoOtp === "string" ? json.demoOtp : null);
      setCountdown(json.expiresInSeconds ?? 300);
      setOtpInput("");
      setOtpStep("otp");
    } catch {
      setOtpError("Gangguan jaringan saat menghubungi server OTP. Coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Memverifikasi kode OTP 6 digit ke server (POST /api/public/kms/verify-otp)
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError("");
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/public/kms/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: phoneInput.trim(),
          code: otpInput.trim(),
        }),
      });

      const json = (await res.json().catch(() => ({}))) as {
        data?: {
          children: VerifiedKmsChild[];
          disclaimer: string;
        };
        error?: string;
      };

      if (!res.ok || !json.data) {
        setOtpError(
          json.error ??
            "Kode OTP tidak valid, telah kedaluwarsa, atau melebihi batas percobaan."
        );
        return;
      }

      const loadedChildren = json.data.children ?? [];
      setVerifiedChildren(loadedChildren);
      setDisclaimerText(json.data.disclaimer ?? "");
      if (loadedChildren[0]) {
        setActiveChildId(loadedChildren[0].id);
        setSelectedVisitId(loadedChildren[0].visits[0]?.id ?? "");
      }
      setOtpStep("verified");
    } catch {
      setOtpError("Gangguan jaringan saat memverifikasi OTP. Silakan coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Mengatur ulang sesi KMS lokal saat pengguna ingin mengganti nomor telepon
  const handleResetSession = () => {
    setOtpStep("phone");
    setOtpInput("");
    setOtpError("");
    setInfoMessage("");
    setServerDemoOtp(null);
    setVerifiedChildren([]);
    setActiveChildId("");
    setSelectedVisitId("");
    setCountdown(0);
  };

  // Tampilan form permintaan / verifikasi OTP sebelum terverifikasi
  if (otpStep !== "verified") {
    return (
      <div className="max-w-lg mx-auto py-4 space-y-6">
        <div className="text-center space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F2DCE4] text-[#9E2B52] text-xs font-bold">
            <Lock className="w-3.5 h-3.5" />
            Tanpa Akun &amp; Tanpa NIK Terbuka (UU PDP)
          </span>
          <h1 className="kila-display text-3xl sm:text-4xl font-extrabold text-[#24151C]">
            Cek KMS Digital Anak
          </h1>
          <p className="text-xs sm:text-sm text-[#543D48]">
            Masukkan Nomor Telepon/WhatsApp orang tua yang terdaftar saat
            kunjungan Posyandu untuk menerima Kode OTP 6 digit.
          </p>
        </div>

        <div className="neu-surface rounded-[28px] p-6 sm:p-8">
          {otpStep === "phone" ? (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div>
                <label
                  htmlFor="kms-phone"
                  className="block text-xs font-bold text-[#24151C] mb-2"
                >
                  Nomor Telepon / WhatsApp Terdaftar
                </label>
                <div className="relative">
                  <input
                    id="kms-phone"
                    type="tel"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="Contoh: 0812xxxxxxxx"
                    className="w-full neu-inset rounded-2xl px-4 py-3.5 pr-11 text-sm font-semibold text-[#24151C] outline-none tabular-nums"
                    required
                  />
                  <Phone className="w-4 h-4 text-[#6B535E] absolute right-4 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              {otpError && (
                <div
                  role="alert"
                  className="p-3 rounded-2xl bg-[#FCE8EE] text-[#A8244B] text-xs font-semibold"
                >
                  {otpError}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full neu-btn-primary py-3.5 rounded-2xl text-sm font-bold text-white disabled:opacity-60"
              >
                {isSubmitting ? "Memproses Permintaan..." : "Kirim Kode OTP"}
              </button>

              <p className="text-[11px] text-[#6B535E] leading-relaxed pt-1">
                Demi perlindungan data pribadi (UU PDP No. 27/2022), sistem
                menerapkan batas permintaan OTP dan tidak menampilkan status
                registrasi nomor sebelum OTP terverifikasi.
              </p>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="p-4 rounded-2xl bg-[#F2DCE4] text-xs text-[#8C1D42] space-y-1.5">
                <p className="font-bold">{infoMessage}</p>
                {serverDemoOtp && (
                  <p className="pt-1 border-t border-[#DFB9C7]">
                    Mode Demo Server (ADR-005) — Kode OTP Anda:{" "}
                    <strong className="text-base tracking-[0.25em] tabular-nums ml-1">
                      {serverDemoOtp}
                    </strong>
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="kms-otp-code"
                    className="text-xs font-bold text-[#24151C]"
                  >
                    Masukkan 6 Digit Kode OTP
                  </label>
                  <span className="text-xs font-bold text-[#B53D65] tabular-nums">
                    {countdown > 0 ? formatCountdown(countdown) : "Kedaluwarsa"}
                  </span>
                </div>
                <input
                  id="kms-otp-code"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpInput}
                  onChange={(e) =>
                    setOtpInput(e.target.value.replace(/\D/g, ""))
                  }
                  placeholder="• • • • • •"
                  className="w-full neu-inset rounded-2xl px-4 py-3.5 text-center text-lg font-extrabold tracking-[0.35em] text-[#24151C] outline-none tabular-nums"
                  required
                />
              </div>

              {otpError && (
                <div
                  role="alert"
                  className="p-3 rounded-2xl bg-[#FCE8EE] text-[#A8244B] text-xs font-semibold"
                >
                  {otpError}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting || otpInput.length !== 6}
                className="w-full neu-btn-primary py-3.5 rounded-2xl text-sm font-bold text-white disabled:opacity-60"
              >
                {isSubmitting
                  ? "Memverifikasi OTP..."
                  : "Verifikasi & Buka KMS Digital"}
              </button>

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setOtpStep("phone");
                    setOtpError("");
                  }}
                  className="font-bold text-[#543D48] hover:text-[#B53D65]"
                >
                  ← Ganti Nomor
                </button>
                {serverDemoOtp && (
                  <button
                    type="button"
                    onClick={() => {
                      setOtpInput(serverDemoOtp);
                      setOtpError("");
                    }}
                    className="font-bold text-[#B53D65] hover:underline"
                  >
                    Isi OTP Demo
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  // Keadaan kosong bila OTP valid tetapi nomor belum terhubung dengan data balita mana pun
  if (!activeChild || !chartChild) {
    return (
      <div className="max-w-lg mx-auto py-8">
        <div className="neu-surface rounded-[28px] p-6 sm:p-8 text-center space-y-4">
          <h1 className="kila-heading text-2xl font-extrabold text-[#24151C]">
            Belum Ada Data KMS Terhubung
          </h1>
          <p className="text-xs sm:text-sm text-[#543D48] leading-relaxed">
            Nomor telepon yang diverifikasi belum memiliki catatan balita di
            Posyandu. Pastikan nomor telepon sesuai dengan yang didaftarkan
            kepada Kader Posyandu.
          </p>
          <button
            type="button"
            onClick={handleResetSession}
            className="neu-btn-primary px-6 py-3 rounded-full text-xs font-bold text-white"
          >
            Coba Nomor Lain
          </button>
        </div>
      </div>
    );
  }

  // Kunjungan terbaru dan kunjungan terpilih untuk panel detail Z-score
  const latestVisit = activeChild.visits[0] ?? null;
  const selectedVisit =
    activeChild.visits.find((v) => v.id === selectedVisitId) ?? latestVisit;

  return (
    <div className="space-y-7">
      {/* Top Bar: Switcher Anak + Keluar Sesi KMS */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {verifiedChildren.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setActiveChildId(c.id);
                setSelectedVisitId(c.visits[0]?.id ?? "");
              }}
              className={`px-4 py-2 rounded-full text-xs font-bold tabular-nums ${
                c.id === activeChild.id
                  ? "neu-btn-primary text-white"
                  : "neu-btn text-[#543D48]"
              }`}
            >
              {c.maskedName}
              {c.visits[0] ? ` (${c.visits[0].ageMonths} Bln)` : ""}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleResetSession}
          className="neu-btn px-4 py-2 rounded-full text-xs font-bold text-[#543D48]"
        >
          Keluar Sesi KMS / Ganti Nomor
        </button>
      </div>

      {/* Header Identitas Anak Disamarkan (Tanpa Nama Asli / NIK Terbuka) */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
            KMS Digital • Identitas Disamarkan (UU PDP)
          </p>
          <h1 className="kila-display text-3xl sm:text-4xl font-extrabold text-[#24151C] mt-1">
            {activeChild.maskedName}
          </h1>
          <p className="text-sm text-[#543D48] mt-1 tabular-nums">
            {latestVisit ? `${latestVisit.ageMonths} Bulan • ` : ""}
            {activeChild.gender === "L" ? "Laki-laki" : "Perempuan"} •{" "}
            {activeChild.posyandu.name} (Kel. {activeChild.posyandu.kelurahan})
          </p>
        </div>
        {selectedVisit && (
          <StatusBadge status={deriveOverallStatus(selectedVisit)} />
        )}
      </section>

      {!latestVisit || !selectedVisit ? (
        <div className="neu-surface-sm rounded-3xl p-6 text-xs text-[#543D48]">
          Belum ada catatan kunjungan penimbangan untuk balita ini.
        </div>
      ) : (
        <>
          {/* 4 Kartu Metrik Antropometri Terakhir */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: "Berat Badan",
                val: formatIdNumber(latestVisit.weightKg),
                unit: "kg",
                icon: Scale,
              },
              {
                label: "Tinggi Badan",
                val: formatIdNumber(latestVisit.heightCm),
                unit: "cm",
                icon: Ruler,
              },
              {
                label: "LiLA",
                val: formatIdNumber(latestVisit.muacCm),
                unit: "cm",
                icon: Activity,
              },
              {
                label: "Lingkar Kepala",
                val: formatIdNumber(latestVisit.headCircCm),
                unit: "cm",
                icon: CircleDashed,
              },
            ].map((m) => {
              const Icon = m.icon;
              return (
                <div key={m.label} className="neu-surface-sm rounded-3xl p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#6B535E]">
                      {m.label}
                    </span>
                    <Icon className="w-4 h-4 text-[#B53D65]" />
                  </div>
                  <p className="mt-3 text-2xl sm:text-3xl font-extrabold text-[#24151C] tabular-nums">
                    {m.val}{" "}
                    <span className="text-sm font-semibold text-[#6B535E]">
                      {m.unit}
                    </span>
                  </p>
                </div>
              );
            })}
          </section>

          {/* Grafik Kurva Pertumbuhan WHO Interaktif */}
          <section className="neu-surface rounded-[28px] p-6 sm:p-7 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="kila-heading text-xl font-extrabold text-[#24151C]">
                  Kurva Pertumbuhan Standar WHO
                </h2>
                <p className="text-xs text-[#543D48]">
                  Klik titik pengukuran pada grafik atau baris riwayat di bawah
                  untuk melihat rincian Z-score ({selectedVisit.whoVersion}).
                </p>
              </div>
              <div className="neu-inset p-1 rounded-full inline-flex gap-1 self-start sm:self-auto">
                {CHART_TABS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setChartTab(t)}
                    className={`px-4 py-2 rounded-full text-xs font-bold transition-colors ${
                      chartTab === t
                        ? "bg-[#B53D65] text-white"
                        : "text-[#543D48] hover:text-[#24151C]"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-8">
                <WhoGrowthChartSvg
                  child={chartChild}
                  tab={chartTab}
                  selectedVisitId={selectedVisit.id}
                  onSelectVisit={setSelectedVisitId}
                />
              </div>

              <div className="lg:col-span-4 neu-inset rounded-3xl p-5 space-y-3">
                <span className="inline-block px-3 py-1 rounded-full bg-[#F9F0F3] text-[#B53D65] text-[11px] font-bold">
                  Pengukuran Terpilih
                </span>
                <div>
                  <p className="text-base font-extrabold text-[#24151C]">
                    {formatFullIdDate(selectedVisit.visitDate)}
                  </p>
                  <p className="text-xs text-[#543D48] tabular-nums">
                    Umur {selectedVisit.ageMonths} bulan
                  </p>
                </div>
                <p className="text-3xl font-extrabold text-[#24151C] tabular-nums">
                  {chartTab === "TB/U"
                    ? `${formatIdNumber(selectedVisit.heightCm)} cm`
                    : `${formatIdNumber(selectedVisit.weightKg)} kg`}
                </p>
                <div className="space-y-1 text-xs font-bold tabular-nums">
                  <p
                    className={
                      chartTab === "BB/U" ? "text-[#B53D65]" : "text-[#543D48]"
                    }
                  >
                    BB/U: {selectedVisit.statusBbu} (
                    {formatZScore(selectedVisit.zBbu)})
                  </p>
                  <p
                    className={
                      chartTab === "TB/U" ? "text-[#B53D65]" : "text-[#543D48]"
                    }
                  >
                    TB/U: {selectedVisit.statusTbu} (
                    {formatZScore(selectedVisit.zTbu)})
                  </p>
                  <p
                    className={
                      chartTab === "BB/TB" ? "text-[#B53D65]" : "text-[#543D48]"
                    }
                  >
                    BB/TB: {selectedVisit.statusBbtb} (
                    {formatZScore(selectedVisit.zBbtb)})
                  </p>
                </div>

                {selectedVisit.givenItems.length > 0 && (
                  <div className="pt-2 border-t border-[#DFCBD3]">
                    <p className="text-[11px] font-bold text-[#6B535E] flex items-center gap-1">
                      <Syringe className="w-3.5 h-3.5 text-[#B53D65]" />
                      Imunisasi / Suplemen Diterima:
                    </p>
                    <p className="text-xs font-semibold text-[#24151C] mt-0.5">
                      {selectedVisit.givenItems.join(", ")}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Disclaimer Skrining WHO Deterministik (Bukan AI) */}
            <div className="rounded-2xl bg-[#EFE2E7] p-4 flex items-start gap-3 text-xs text-[#543D48]">
              <ShieldCheck className="w-4 h-4 text-[#B53D65] shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                {disclaimerText ||
                  "Hasil kalkulasi Z-score berdasarkan kurva standar antropometri WHO (Permenkes RI No. 2 Tahun 2020) merupakan indikasi skrining awal deterministik (bukan AI dan bukan diagnosis medis final). Konfirmasikan hasil dengan Bidan Desa atau Dokter Puskesmas."}
              </p>
            </div>
          </section>

          {/* Riwayat Kunjungan & Imunisasi */}
          <section className="neu-surface rounded-[28px] p-6 sm:p-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="kila-heading text-xl font-extrabold text-[#24151C]">
                  Riwayat Kunjungan &amp; Imunisasi
                </h2>
                <p className="text-xs text-[#543D48]">
                  Catatan alergi/kondisi khusus:{" "}
                  {activeChild.allergies ?? "Tidak ada catatan alergi."}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B53D65] tabular-nums">
                <CalendarIcon className="w-4 h-4" />
                {activeChild.visits.length} Kunjungan Tercatat
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[600px]">
                <thead>
                  <tr className="border-b border-[#E5D2DA] text-[11px] font-bold uppercase tracking-wider text-[#6B535E]">
                    <th className="py-3 px-3">Tanggal</th>
                    <th className="py-3 px-3">Umur</th>
                    <th className="py-3 px-3">BB / TB</th>
                    <th className="py-3 px-3">LiLA / LK</th>
                    <th className="py-3 px-3">Imunisasi &amp; Vitamin</th>
                    <th className="py-3 px-3">Indikasi WHO</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE1E7] text-xs">
                  {activeChild.visits.map((v) => {
                    const isSelected = v.id === selectedVisit.id;
                    return (
                      <tr
                        key={v.id}
                        onClick={() => setSelectedVisitId(v.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? "bg-[#F2DCE4]/65"
                            : "hover:bg-[#EFE2E7]/60"
                        }`}
                      >
                        <td className="py-3.5 px-3 font-extrabold text-[#24151C]">
                          {formatFullIdDate(v.visitDate)}
                        </td>
                        <td className="py-3.5 px-3 text-[#543D48] tabular-nums">
                          {v.ageMonths} bln
                        </td>
                        <td className="py-3.5 px-3 font-bold text-[#24151C] tabular-nums">
                          {formatIdNumber(v.weightKg)} kg •{" "}
                          {formatIdNumber(v.heightCm)} cm
                        </td>
                        <td className="py-3.5 px-3 text-[#543D48] tabular-nums">
                          {formatIdNumber(v.muacCm)} cm •{" "}
                          {formatIdNumber(v.headCircCm)} cm
                        </td>
                        <td className="py-3.5 px-3 text-[#543D48]">
                          {v.givenItems.length > 0
                            ? v.givenItems.join(", ")
                            : "—"}
                        </td>
                        <td className="py-3.5 px-3">
                          <StatusBadge status={deriveOverallStatus(v)} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
