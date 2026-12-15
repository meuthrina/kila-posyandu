/**
 * ============================================================================
 * KALKULATOR Z-SCORE ANTROPOMETRI WHO DETERMINISTIK (KILA POSYANDU CILEGON)
 * ============================================================================
 *
 * Referensi Standar & Regulasi:
 * 1. World Health Organization (WHO) Child Growth Standards (2006) — Kurva
 *    pertumbuhan anak usia 0–24 bulan untuk indikator:
 *    - BB/U  : Berat Badan menurut Umur (Weight-for-Age)
 *    - TB/U  : Panjang/Tinggi Badan menurut Umur (Length/Height-for-Age)
 *    - BB/TB : Berat Badan menurut Panjang/Tinggi Badan (Weight-for-Length/Height)
 * 2. Peraturan Menteri Kesehatan Republik Indonesia Nomor 2 Tahun 2020
 *    tentang Standar Antropometri Anak.
 * 3. Etika Sistem Pendukung Keputusan (ACM Code of Ethics 2018 & SE Menkominfo
 *    No. 9 Tahun 2023):
 *    PENTING — Hasil perhitungan Z-score deterministik pada modul ini hanya
 *    berfungsi sebagai INDIKASI SKRINING AWAL untuk membantu pemantauan rutin
 *    oleh Kader Posyandu dan orang tua/wali, BUKAN diagnosis klinis atau medis
 *    final. Setiap indikasi risiko (< -2 SD atau > +2 SD) wajib dikonfirmasi
 *    lebih lanjut oleh Bidan Desa, Tenaga Gizi, atau Dokter Puskesmas.
 */

export type ChildGender = "Laki-laki" | "Perempuan";

export type NutritionalOverallStatus = "Normal" | "Perlu pantau" | "Risiko pendek";

export interface WhoStandardsConfig {
  referenceDoc: string;
  severeCutoff: number;
  riskCutoff: number;
  watchCutoff: number;
  overCutoff: number;
  clinicalDisclaimer: string;
}

export interface WhoInterpolatedRef {
  sd3n: number;
  sd2n: number;
  med: number;
  sd2p: number;
  sd3p: number;
}

export interface WhoAgeRefRow extends WhoInterpolatedRef {
  /** Umur dalam bulan (0–24 bulan) */
  m: number;
}

export interface WhoHeightRefRow extends WhoInterpolatedRef {
  /** Panjang / Tinggi Badan dalam sentimeter (65–95 cm) */
  h: number;
}

export interface WhoAssessmentInput {
  ageMonths: number;
  gender: ChildGender;
  bb: number;
  tb: number;
  standards?: Partial<WhoStandardsConfig>;
}

export interface WhoAssessmentResult {
  zBBU: number;
  zTBU: number;
  zBBTB: number;
  labelBBU: string;
  labelTBU: string;
  labelBBTB: string;
  overallStatus: NutritionalOverallStatus;
}

/**
 * Format angka desimal bergaya Indonesia (koma sebagai pemisah desimal).
 */
export function formatIdNumber(num: number | null | undefined, decimals = 1): string {
  if (num === null || num === undefined || Number.isNaN(Number(num))) return "—";
  return Number(num).toFixed(decimals).replace(".", ",");
}

/**
 * Format nilai Z-score dengan tanda eksplisit (+ / −) sesuai konvensi KMS.
 */
export function formatZScore(z: number | null | undefined): string {
  if (z === null || z === undefined || Number.isNaN(Number(z))) return "Z —";
  const rounded = Number(z).toFixed(1).replace(".", ",");
  if (z > 0) return `Z +${rounded}`;
  if (z < 0) return `Z −${rounded.replace("-", "")}`;
  return "Z 0,0";
}

/**
 * Penyamaran nama lengkap anak sesuai prinsip Privacy by Design (UU PDP No. 27/2022).
 * Contoh: "Arka Pratama" -> "Ananda A*** P***"
 */
export function maskChildName(fullName: string): string {
  const cleaned = fullName.trim();
  if (cleaned.startsWith("Ananda ")) return cleaned;
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Ananda ***";
  return (
    "Ananda " +
    parts
      .map((p) => (p.length > 1 ? `${p[0].toUpperCase()}***` : `${p.toUpperCase()}**`))
      .join(" ")
  );
}

// ============================================================================
// TABEL REFERENSI KURVA PERTUMBUHAN WHO (0–24 BULAN & 65–95 CM)
// Acuan: Lampiran Permenkes RI No. 2 Tahun 2020 / WHO Child Growth Standards
// ============================================================================

export const WHO_BBU_BOYS: WhoAgeRefRow[] = [
  { m: 0, sd3n: 2.1, sd2n: 2.5, med: 3.3, sd2p: 4.4, sd3p: 5.0 },
  { m: 3, sd3n: 4.4, sd2n: 5.0, med: 6.4, sd2p: 8.0, sd3p: 9.0 },
  { m: 6, sd3n: 5.7, sd2n: 6.4, med: 7.9, sd2p: 9.8, sd3p: 10.9 },
  { m: 9, sd3n: 6.5, sd2n: 7.2, med: 8.9, sd2p: 11.0, sd3p: 12.3 },
  { m: 12, sd3n: 7.0, sd2n: 7.7, med: 9.6, sd2p: 12.0, sd3p: 13.3 },
  { m: 18, sd3n: 7.8, sd2n: 8.8, med: 10.9, sd2p: 13.7, sd3p: 15.3 },
  { m: 24, sd3n: 8.6, sd2n: 9.7, med: 12.3, sd2p: 15.3, sd3p: 17.1 },
];

export const WHO_BBU_GIRLS: WhoAgeRefRow[] = [
  { m: 0, sd3n: 2.0, sd2n: 2.4, med: 3.2, sd2p: 4.2, sd3p: 4.8 },
  { m: 3, sd3n: 4.0, sd2n: 4.5, med: 5.8, sd2p: 7.5, sd3p: 8.5 },
  { m: 6, sd3n: 5.1, sd2n: 5.7, med: 7.3, sd2p: 9.3, sd3p: 10.6 },
  { m: 9, sd3n: 5.8, sd2n: 6.5, med: 8.2, sd2p: 10.5, sd3p: 12.0 },
  { m: 12, sd3n: 6.3, sd2n: 7.0, med: 8.9, sd2p: 11.5, sd3p: 13.1 },
  { m: 18, sd3n: 7.2, sd2n: 8.1, med: 10.2, sd2p: 13.2, sd3p: 15.1 },
  { m: 24, sd3n: 8.1, sd2n: 9.0, med: 11.5, sd2p: 14.8, sd3p: 17.0 },
];

export const WHO_TBU_BOYS: WhoAgeRefRow[] = [
  { m: 0, sd3n: 44.2, sd2n: 46.1, med: 49.9, sd2p: 53.7, sd3p: 55.6 },
  { m: 3, sd3n: 55.3, sd2n: 57.3, med: 61.4, sd2p: 65.5, sd3p: 67.6 },
  { m: 6, sd3n: 61.2, sd2n: 63.3, med: 67.6, sd2p: 71.9, sd3p: 74.0 },
  { m: 9, sd3n: 65.2, sd2n: 67.5, med: 72.0, sd2p: 76.5, sd3p: 78.7 },
  { m: 12, sd3n: 68.6, sd2n: 71.0, med: 75.7, sd2p: 80.5, sd3p: 82.9 },
  { m: 18, sd3n: 74.2, sd2n: 76.9, med: 82.3, sd2p: 87.7, sd3p: 90.4 },
  { m: 24, sd3n: 78.7, sd2n: 81.7, med: 87.6, sd2p: 93.6, sd3p: 96.6 },
];

export const WHO_TBU_GIRLS: WhoAgeRefRow[] = [
  { m: 0, sd3n: 43.6, sd2n: 45.4, med: 49.1, sd2p: 52.9, sd3p: 54.7 },
  { m: 3, sd3n: 53.5, sd2n: 55.6, med: 59.8, sd2p: 64.0, sd3p: 66.1 },
  { m: 6, sd3n: 58.9, sd2n: 61.2, med: 65.7, sd2p: 70.3, sd3p: 72.5 },
  { m: 9, sd3n: 62.9, sd2n: 65.3, med: 70.1, sd2p: 75.0, sd3p: 77.4 },
  { m: 12, sd3n: 66.3, sd2n: 68.9, med: 74.0, sd2p: 79.2, sd3p: 81.7 },
  { m: 18, sd3n: 72.0, sd2n: 74.9, med: 80.7, sd2p: 86.5, sd3p: 89.4 },
  { m: 24, sd3n: 76.7, sd2n: 79.9, med: 86.4, sd2p: 92.9, sd3p: 96.1 },
];

export const WHO_BBTB_REF: WhoHeightRefRow[] = [
  { h: 65, sd3n: 5.9, sd2n: 6.4, med: 7.4, sd2p: 8.6, sd3p: 9.3 },
  { h: 70, sd3n: 6.8, sd2n: 7.3, med: 8.4, sd2p: 9.8, sd3p: 10.6 },
  { h: 75, sd3n: 7.7, sd2n: 8.3, med: 9.6, sd2p: 11.1, sd3p: 12.0 },
  { h: 80, sd3n: 8.5, sd2n: 9.2, med: 10.6, sd2p: 12.4, sd3p: 13.4 },
  { h: 85, sd3n: 9.4, sd2n: 10.1, med: 11.7, sd2p: 13.7, sd3p: 14.9 },
  { h: 90, sd3n: 10.2, sd2n: 11.0, med: 12.8, sd2p: 15.0, sd3p: 16.3 },
  { h: 95, sd3n: 11.0, sd2n: 11.9, med: 13.9, sd2p: 16.3, sd3p: 17.8 },
];

/**
 * Interpolasi linier nilai referensi SD WHO di antara titik-titik tabel.
 */
export function interpolateRef<K extends "m" | "h">(
  table: Array<WhoInterpolatedRef & Record<K, number>>,
  key: K,
  value: number
): WhoInterpolatedRef {
  const firstVal = table[0][key];
  const lastRow = table[table.length - 1];
  const lastVal = lastRow[key];
  const clamped = Math.max(firstVal, Math.min(lastVal, value));

  for (let i = 0; i < table.length - 1; i++) {
    const a = table[i];
    const b = table[i + 1];
    if (clamped >= a[key] && clamped <= b[key]) {
      const span = b[key] - a[key];
      const t = span === 0 ? 0 : (clamped - a[key]) / span;
      return {
        sd3n: a.sd3n + t * (b.sd3n - a.sd3n),
        sd2n: a.sd2n + t * (b.sd2n - a.sd2n),
        med: a.med + t * (b.med - a.med),
        sd2p: a.sd2p + t * (b.sd2p - a.sd2p),
        sd3p: a.sd3p + t * (b.sd3p - a.sd3p),
      };
    }
  }

  return {
    sd3n: lastRow.sd3n,
    sd2n: lastRow.sd2n,
    med: lastRow.med,
    sd2p: lastRow.sd2p,
    sd3p: lastRow.sd3p,
  };
}

/**
 * Menghitung simpangan baku (Z-score) asimetris di atas atau di bawah median WHO.
 */
export function calcZFromRef(val: number, ref: WhoInterpolatedRef): number {
  if (val >= ref.med) {
    const sdUnit = (ref.sd2p - ref.med) / 2;
    return sdUnit > 0 ? (val - ref.med) / sdUnit : 0;
  }
  const sdUnit = (ref.med - ref.sd2n) / 2;
  return sdUnit > 0 ? (val - ref.med) / sdUnit : 0;
}

/**
 * Kalkulasi deterministik indikator antropometri BB/U, TB/U, dan BB/TB
 * berdasarkan Permenkes RI No. 2 Tahun 2020 (bukan diagnosis klinis final).
 */
export function computeWhoAssessment({
  ageMonths,
  gender,
  bb,
  tb,
  standards,
}: WhoAssessmentInput): WhoAssessmentResult {
  const isBoy = gender === "Laki-laki";
  const bbuRef = interpolateRef(isBoy ? WHO_BBU_BOYS : WHO_BBU_GIRLS, "m", ageMonths);
  const tbuRef = interpolateRef(isBoy ? WHO_TBU_BOYS : WHO_TBU_GIRLS, "m", ageMonths);
  const bbtbRef = interpolateRef(WHO_BBTB_REF, "h", tb);

  const zBBU = Number(calcZFromRef(bb, bbuRef).toFixed(1));
  const zTBU = Number(calcZFromRef(tb, tbuRef).toFixed(1));
  const zBBTB = Number(calcZFromRef(bb, bbtbRef).toFixed(1));

  const severeCutoff = standards?.severeCutoff ?? -3.0;
  const riskCutoff = standards?.riskCutoff ?? -2.0;
  const watchCutoff = standards?.watchCutoff ?? -1.5;
  const overCutoff = standards?.overCutoff ?? 2.0;

  const labelBBU =
    zBBU < severeCutoff
      ? "Berat sangat kurang (BGM)"
      : zBBU < riskCutoff
        ? "Berat badan kurang"
        : zBBU > overCutoff
          ? "Risiko berat lebih"
          : "Normal";

  const labelTBU =
    zTBU < severeCutoff
      ? "Risiko sangat pendek"
      : zTBU < riskCutoff
        ? `Risiko pendek (< ${formatIdNumber(riskCutoff)} SD)`
        : zTBU > 3
          ? "Tinggi"
          : "Normal";

  const labelBBTB =
    zBBTB < severeCutoff
      ? "Gizi buruk"
      : zBBTB < riskCutoff
        ? "Gizi kurang"
        : zBBTB > overCutoff
          ? "Gizi lebih"
          : "Gizi baik";

  let overallStatus: NutritionalOverallStatus = "Normal";
  if (zTBU < riskCutoff || zBBU < severeCutoff) {
    overallStatus = "Risiko pendek";
  } else if (
    zBBU < watchCutoff ||
    zBBTB < watchCutoff ||
    zTBU < watchCutoff ||
    zBBTB > overCutoff
  ) {
    overallStatus = "Perlu pantau";
  }

  return {
    zBBU,
    zTBU,
    zBBTB,
    labelBBU,
    labelTBU,
    labelBBTB,
    overallStatus,
  };
}
