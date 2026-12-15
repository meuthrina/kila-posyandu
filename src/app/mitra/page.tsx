"use client";

import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { useKila } from "@/context/KilaContext";

export default function MitraDampakPage() {
  const { posyanduList, childrenData, socialImpactMetrics } = useKila();

  const referredCount =
    socialImpactMetrics.baseInterventionCount +
    childrenData.filter((c) => c.referred).length -
    1;

  return (
    <div className="space-y-8">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
            Transparansi Agregat Regional • Tanpa Data Pribadi Anak
          </p>
          <h1 className="kila-display text-3xl sm:text-5xl font-extrabold text-[#24151C]">
            Dampak Sosial &amp; Mitra CSR
          </h1>
          <p className="text-sm sm:text-base text-[#543D48] max-w-2xl">
            Ringkasan indikator kesehatan ibu &amp; anak Kota Cilegon untuk
            kolaborasi Puskesmas, Pemerintah Daerah, dan Mitra CSR Industri.
          </p>
        </div>
        <Link
          href="/login"
          className="neu-btn-primary px-5 py-3 rounded-full text-xs font-bold text-white self-start md:self-auto"
        >
          Masuk Portal Mitra Puskesmas →
        </Link>
      </section>

      {/* Privacy Notice */}
      <div className="neu-surface-sm rounded-3xl p-4 flex items-start gap-3 text-xs text-[#543D48]">
        <ShieldCheck className="w-5 h-5 text-[#B53D65] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-[#24151C]">
            Perlindungan Data Agregat (UU PDP):
          </strong>{" "}
          {socialImpactMetrics.privacyNotice}
        </p>
      </div>

      {/* 4 Agregat KPI */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="neu-surface-sm rounded-3xl p-5">
          <p className="text-xs font-bold text-[#6B535E]">Posyandu Terhubung</p>
          <p className="text-3xl font-extrabold text-[#24151C] mt-1 tabular-nums">
            {posyanduList.length}
          </p>
          <p className="text-[11px] text-[#B53D65] font-semibold mt-1">
            {socialImpactMetrics.regionLabel}
          </p>
        </div>

        <div className="neu-surface-sm rounded-3xl p-5">
          <p className="text-xs font-bold text-[#6B535E]">Cakupan Imunisasi</p>
          <p className="text-3xl font-extrabold text-[#146E4B] mt-1 tabular-nums">
            {socialImpactMetrics.immunizationCoveragePct}%
          </p>
          <p className="text-[11px] text-[#6B535E] mt-1 tabular-nums">
            {socialImpactMetrics.immunizationCoverageDetail}
          </p>
        </div>

        <div className="neu-surface-sm rounded-3xl p-5">
          <p className="text-xs font-bold text-[#6B535E]">Jangkauan Layanan</p>
          <p className="text-3xl font-extrabold text-[#B53D65] mt-1 tabular-nums">
            {socialImpactMetrics.serviceReachPct}%
          </p>
          <p className="text-[11px] text-[#6B535E] mt-1 tabular-nums">
            {socialImpactMetrics.serviceReachDetail}
          </p>
        </div>

        <div className="neu-surface-sm rounded-3xl p-5">
          <p className="text-xs font-bold text-[#6B535E]">
            Tindak Lanjut Intervensi
          </p>
          <p className="text-3xl font-extrabold text-[#24151C] mt-1 tabular-nums">
            {referredCount}/{socialImpactMetrics.totalRiskTargetCount}
          </p>
          <p className="text-[11px] text-[#146E4B] font-semibold mt-1">
            Kasus berisiko didampingi
          </p>
        </div>
      </section>

      {/* Tren Stunting & Skema Kemitraan */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 neu-surface rounded-[28px] p-6 space-y-4">
          <h2 className="kila-heading text-lg font-extrabold text-[#24151C]">
            {socialImpactMetrics.stuntingTrendTitle}
          </h2>
          <p className="text-xs text-[#543D48]">
            {socialImpactMetrics.stuntingTrendSubtitle}
          </p>
          <div className="space-y-3.5 pt-2">
            {socialImpactMetrics.stuntingTrends.map((b) => (
              <div key={b.month} className="flex items-center gap-3">
                <span className="w-16 text-xs font-bold text-[#543D48]">
                  {b.month}
                </span>
                <div className="flex-1 h-4 rounded-full neu-inset p-0.5 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#DF7A9B] to-[#B53D65]"
                    style={{ width: b.barWidth }}
                  />
                </div>
                <span className="w-10 text-right text-xs font-extrabold text-[#24151C] tabular-nums">
                  {b.percentage}%
                </span>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-[#6B535E] pt-2">
            {socialImpactMetrics.simulationDisclaimer}
          </p>
        </div>

        <div className="lg:col-span-6 neu-surface rounded-[28px] p-6 space-y-4">
          <h2 className="kila-heading text-lg font-extrabold text-[#24151C]">
            Skema Kolaborasi &amp; Kemitraan
          </h2>
          <div className="space-y-3">
            {socialImpactMetrics.partnershipSchemes.map((scheme) => (
              <div key={scheme.id} className="neu-inset rounded-2xl p-4">
                <p className="text-xs font-extrabold text-[#B53D65]">
                  {scheme.title}
                </p>
                <p className="text-xs text-[#543D48] mt-1 leading-relaxed">
                  {scheme.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
