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
import { useKila } from "@/context/KilaContext";
import { DEMO_PARENT_PHONES } from "@/data/mockKila";
import {
  computeWhoAssessment,
  formatIdNumber,
  formatZScore,
} from "@/lib/whoCalculator";
import StatusBadge from "@/components/StatusBadge";
import WhoGrowthChartSvg, {
  type WhoChartTab,
} from "@/components/WhoGrowthChartSvg";

const CHART_TABS: WhoChartTab[] = ["BB/U", "TB/U", "BB/TB"];

export default function CekKmsPage() {
  const {
    childrenData,
    posyanduList,
    activeChildId,
    setActiveChildId,
    verifiedParentPhone,
    setVerifiedParentPhone,
    whoStandards,
    showToast,
  } = useKila();

  const [phoneInput, setPhoneInput] = useState<string>(
    verifiedParentPhone ?? ""
  );
  const [otpStep, setOtpStep] = useState<"phone" | "otp" | "verified">(
    verifiedParentPhone ? "verified" : "phone"
  );
  const [generatedOtp, setGeneratedOtp] = useState<string>("");
  const [otpInput, setOtpInput] = useState<string>("");
  const [otpError, setOtpError] = useState<string>("");
  const [countdown, setCountdown] = useState<number>(0);

  const [chartTab, setChartTab] = useState<WhoChartTab>("BB/U");
  const [selectedVisitId, setSelectedVisitId] = useState<string>("");

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => setCountdown((c) => c - 1), 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const parentChildren = useMemo(() => {
    if (!verifiedParentPhone) return [];
    return childrenData.filter((c) => c.phone === verifiedParentPhone);
  }, [childrenData, verifiedParentPhone]);

  const activeChild =
    parentChildren.find((c) => c.id === activeChildId) ??
    parentChildren[0] ??
    childrenData[0];

  const resolvedVisitId =
    activeChild?.visits.some((v) => v.id === selectedVisitId)
      ? selectedVisitId
      : (activeChild?.visits[0]?.id ?? "");

  const handleRequestOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError("");
    const norm = phoneInput.replace(/\D/g, "");
    const found = childrenData.filter((c) => c.phone === norm);
    if (found.length === 0) {
      setOtpError(
        "Nomor telepon belum terdaftar di Posyandu mana pun. Pilih salah satu nomor demo di bawah."
      );
      return;
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setGeneratedOtp(code);
    setOtpInput("");
    setCountdown(60);
    setOtpStep("otp");
    showToast(`Simulasi WhatsApp/SMS OTP ke ${norm}: ${code}`, "info");
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError("");
    if (countdown <= 0) {
      setOtpError("Kode OTP telah kedaluwarsa. Silakan kirim ulang kode OTP.");
      return;
    }
    if (otpInput.trim() !== generatedOtp) {
      setOtpError("Kode OTP tidak cocok. Gunakan kode OTP simulasi yang dikirim.");
      return;
    }
    const norm = phoneInput.replace(/\D/g, "");
    const found = childrenData.filter((c) => c.phone === norm);
    setVerifiedParentPhone(norm);
    if (found[0]) {
      setActiveChildId(found[0].id);
      setSelectedVisitId(found[0].visits[0]?.id ?? "");
    }
    setOtpStep("verified");
    showToast("Verifikasi berhasil! Menampilkan KMS Digital anak Anda.", "success");
  };

  if (otpStep !== "verified" || parentChildren.length === 0) {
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
                    placeholder="Contoh: 081234567890"
                    className="w-full neu-inset rounded-2xl px-4 py-3.5 pr-11 text-sm font-semibold text-[#24151C] outline-none tabular-nums"
                    required
                  />
                  <Phone className="w-4 h-4 text-[#6B535E] absolute right-4 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              {otpError && (
                <div className="p-3 rounded-2xl bg-[#FCE8EE] text-[#A8244B] text-xs font-semibold">
                  {otpError}
                </div>
              )}

              <button
                type="submit"
                className="w-full neu-btn-primary py-3.5 rounded-2xl text-sm font-bold text-white"
              >
                Kirim Kode OTP
              </button>

              <div className="pt-2 space-y-2">
                <p className="text-[11px] font-bold text-[#6B535E]">
                  Nomor Demo Terdaftar:
                </p>
                <div className="flex flex-wrap gap-2">
                  {DEMO_PARENT_PHONES.map((d) => (
                    <button
                      key={d.phone}
                      type="button"
                      onClick={() => {
                        setPhoneInput(d.phone);
                        setOtpError("");
                      }}
                      className="neu-btn px-3 py-1.5 rounded-xl text-[11px] font-bold text-[#543D48] tabular-nums"
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="p-4 rounded-2xl bg-[#F2DCE4] text-xs text-[#8C1D42]">
                <p className="font-bold tabular-nums">
                  Simulasi WhatsApp/SMS OTP ke {phoneInput}
                </p>
                <p className="mt-1">
                  Kode OTP Anda:{" "}
                  <strong className="text-base tracking-[0.25em] tabular-nums ml-1">
                    {generatedOtp}
                  </strong>
                </p>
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
                    {countdown > 0 ? `${countdown} dtk` : "Kedaluwarsa"}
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
                <div className="p-3 rounded-2xl bg-[#FCE8EE] text-[#A8244B] text-xs font-semibold">
                  {otpError}
                </div>
              )}

              <button
                type="submit"
                className="w-full neu-btn-primary py-3.5 rounded-2xl text-sm font-bold text-white"
              >
                Verifikasi &amp; Buka KMS Digital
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
                <button
                  type="button"
                  onClick={() => {
                    setOtpInput(generatedOtp);
                    setOtpError("");
                  }}
                  className="font-bold text-[#B53D65] hover:underline"
                >
                  Isi OTP Otomatis
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  // Tampilan KMS Digital Terverifikasi
  const latestVisit = activeChild.visits[0];
  const selectedVisit =
    activeChild.visits.find((v) => v.id === resolvedVisitId) ?? latestVisit;
  const posyanduObj = posyanduList.find((p) => p.id === activeChild.posyanduId);

  const assessment = computeWhoAssessment({
    ageMonths: selectedVisit.ageMonths,
    gender: activeChild.gender,
    bb: selectedVisit.bb,
    tb: selectedVisit.tb,
    standards: whoStandards,
  });

  return (
    <div className="space-y-7">
      {/* Top Bar: Switcher Anak (bila >1 anak terdaftar pada nomor HP sama) + Ganti Nomor */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {parentChildren.map((c) => (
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
              {c.maskedName} ({c.ageMonths} Bln)
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setVerifiedParentPhone(null);
            setOtpStep("phone");
            setOtpInput("");
            setGeneratedOtp("");
          }}
          className="neu-btn px-4 py-2 rounded-full text-xs font-bold text-[#543D48]"
        >
          Keluar Sesi KMS / Ganti Nomor
        </button>
      </div>

      {/* Header Identitas Anak Disamarkan (Tanpa NIK / ID Publik) */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
            KMS Digital • Identitas Disamarkan (UU PDP)
          </p>
          <h1 className="kila-display text-3xl sm:text-4xl font-extrabold text-[#24151C] mt-1">
            {activeChild.maskedName}
          </h1>
          <p className="text-sm text-[#543D48] mt-1 tabular-nums">
            {activeChild.ageMonths} Bulan • {activeChild.gender} •{" "}
            {posyanduObj?.name ?? "Posyandu Kota Cilegon"} • Kontrol Berikutnya:{" "}
            {activeChild.nextControl}
          </p>
        </div>
        <StatusBadge status={assessment.overallStatus} />
      </section>

      {/* 4 Kartu Metrik Antropometri Terakhir */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "Berat Badan",
            val: formatIdNumber(latestVisit.bb),
            unit: "kg",
            icon: Scale,
          },
          {
            label: "Tinggi Badan",
            val: formatIdNumber(latestVisit.tb),
            unit: "cm",
            icon: Ruler,
          },
          {
            label: "LiLA",
            val: formatIdNumber(latestVisit.lila),
            unit: "cm",
            icon: Activity,
          },
          {
            label: "Lingkar Kepala",
            val: formatIdNumber(latestVisit.lk),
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
              untuk melihat rincian Z-score.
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
              child={activeChild}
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
                {selectedVisit.date}
              </p>
              <p className="text-xs text-[#543D48] tabular-nums">
                Umur {selectedVisit.ageMonths} bulan
              </p>
            </div>
            <p className="text-3xl font-extrabold text-[#24151C] tabular-nums">
              {chartTab === "TB/U"
                ? `${formatIdNumber(selectedVisit.tb)} cm`
                : `${formatIdNumber(selectedVisit.bb)} kg`}
            </p>
            <div className="space-y-1 text-xs font-bold tabular-nums">
              <p
                className={
                  chartTab === "BB/U" ? "text-[#B53D65]" : "text-[#543D48]"
                }
              >
                BB/U: {assessment.labelBBU} ({formatZScore(assessment.zBBU)})
              </p>
              <p
                className={
                  chartTab === "TB/U" ? "text-[#B53D65]" : "text-[#543D48]"
                }
              >
                TB/U: {assessment.labelTBU} ({formatZScore(assessment.zTBU)})
              </p>
              <p
                className={
                  chartTab === "BB/TB" ? "text-[#B53D65]" : "text-[#543D48]"
                }
              >
                BB/TB: {assessment.labelBBTB} ({formatZScore(assessment.zBBTB)})
              </p>
            </div>

            {selectedVisit.given.length > 0 && (
              <div className="pt-2 border-t border-[#DFCBD3]">
                <p className="text-[11px] font-bold text-[#6B535E] flex items-center gap-1">
                  <Syringe className="w-3.5 h-3.5 text-[#B53D65]" />
                  Imunisasi / Suplemen Diterima:
                </p>
                <p className="text-xs font-semibold text-[#24151C] mt-0.5">
                  {selectedVisit.given.join(", ")}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Disclaimer Skrining WHO */}
        <div className="rounded-2xl bg-[#EFE2E7] p-4 flex items-start gap-3 text-xs text-[#543D48]">
          <ShieldCheck className="w-4 h-4 text-[#B53D65] shrink-0 mt-0.5" />
          <p className="leading-relaxed">{whoStandards.clinicalDisclaimer}</p>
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
              Catatan alergi/kondisi khusus: {activeChild.allergies}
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
                const rowAssessment = computeWhoAssessment({
                  ageMonths: v.ageMonths,
                  gender: activeChild.gender,
                  bb: v.bb,
                  tb: v.tb,
                  standards: whoStandards,
                });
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
                      {v.date}
                    </td>
                    <td className="py-3.5 px-3 text-[#543D48] tabular-nums">
                      {v.ageMonths} bln
                    </td>
                    <td className="py-3.5 px-3 font-bold text-[#24151C] tabular-nums">
                      {formatIdNumber(v.bb)} kg • {formatIdNumber(v.tb)} cm
                    </td>
                    <td className="py-3.5 px-3 text-[#543D48] tabular-nums">
                      {formatIdNumber(v.lila)} cm • {formatIdNumber(v.lk)} cm
                    </td>
                    <td className="py-3.5 px-3 text-[#543D48]">
                      {v.given.length > 0 ? v.given.join(", ") : "—"}
                    </td>
                    <td className="py-3.5 px-3">
                      <StatusBadge status={rowAssessment.overallStatus} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
