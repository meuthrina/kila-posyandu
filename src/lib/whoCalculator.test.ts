/**
 * Unit test deterministik untuk kalkulator antropometri WHO (BB/U, TB/U, BB/TB).
 * Acuan: docs/context/audit-etika-AI.md (R1 — unit test deterministik lintas usia,
 *        jenis kelamin, dan nilai batas -3 SD, -2 SD, median, +2 SD, +3 SD;
 *        kalkulator ini deterministik, BUKAN AI) & Permenkes RI No. 2 Tahun 2020.
 */

import { describe, expect, it } from "vitest";
import {
  WHO_BBTB_REF,
  WHO_BBU_BOYS,
  WHO_BBU_GIRLS,
  WHO_TBU_BOYS,
  WHO_TBU_GIRLS,
  calcZFromRef,
  computeWhoAssessment,
  formatIdNumber,
  formatZScore,
  interpolateRef,
  maskChildName,
} from "./whoCalculator";

describe("whoCalculator — fungsi bantu format & penyamaran UU PDP", () => {
  // Menguji format angka desimal bergaya Indonesia (pemisah koma) dan nilai kosong
  it("formatIdNumber memformat angka dengan koma dan menangani nilai kosong", () => {
    expect(formatIdNumber(12.34, 1)).toBe("12,3");
    expect(formatIdNumber(87, 1)).toBe("87,0");
    expect(formatIdNumber(null)).toBe("—");
    expect(formatIdNumber(undefined)).toBe("—");
    expect(formatIdNumber(Number.NaN)).toBe("—");
  });

  // Menguji format Z-score positif, negatif (minus Unicode), nol, dan nilai kosong
  it("formatZScore menampilkan tanda eksplisit sesuai konvensi KMS", () => {
    expect(formatZScore(1.25)).toBe("Z +1,3");
    expect(formatZScore(-2.4)).toBe("Z −2,4");
    expect(formatZScore(0)).toBe("Z 0,0");
    expect(formatZScore(null)).toBe("Z —");
    expect(formatZScore(Number.NaN)).toBe("Z —");
  });

  // Menguji penyamaran nama anak (UU PDP No. 27/2022) serta idempotensi prefix Ananda
  it("maskChildName menyamarkan nama anak secara konsisten dan idempoten", () => {
    expect(maskChildName("Arka Pratama")).toBe("Ananda A*** P***");
    expect(maskChildName("  budi  ")).toBe("Ananda B***");
    expect(maskChildName("A")).toBe("Ananda A**");
    expect(maskChildName("Ananda R*** A***")).toBe("Ananda R*** A***");
    expect(maskChildName("   ")).toBe("Ananda ***");
  });
});

describe("whoCalculator — interpolasi linier & clamping tabel WHO", () => {
  // Menguji interpolasi titik tengah usia antara 12 dan 18 bulan (15 bulan)
  it("interpolateRef menghitung titik tengah linier secara presisi", () => {
    // Baris referensi 12 bulan untuk BB/U laki-laki
    const row12 = WHO_BBU_BOYS.find((r) => r.m === 12)!;
    // Baris referensi 18 bulan untuk BB/U laki-laki
    const row18 = WHO_BBU_BOYS.find((r) => r.m === 18)!;
    // Hasil interpolasi tepat di 15 bulan (t = 0.5)
    const ref15 = interpolateRef(WHO_BBU_BOYS, "m", 15);

    expect(ref15.med).toBeCloseTo((row12.med + row18.med) / 2, 5);
    expect(ref15.sd2n).toBeCloseTo((row12.sd2n + row18.sd2n) / 2, 5);
    expect(ref15.sd2p).toBeCloseTo((row12.sd2p + row18.sd2p) / 2, 5);
  });

  // Menguji batas bawah dan atas (clamping) untuk usia < 0 atau > 24 bulan dan TB < 65 atau > 95 cm
  it("interpolateRef melakukan clamping pada nilai di luar rentang tabel", () => {
    // Clamp usia negatif ke baris 0 bulan
    const refUnderAge = interpolateRef(WHO_TBU_GIRLS, "m", -3);
    // Clamp usia melebihi 24 bulan ke baris 24 bulan
    const refOverAge = interpolateRef(WHO_TBU_GIRLS, "m", 36);
    // Clamp tinggi di bawah 65 cm ke baris 65 cm
    const refUnderHeight = interpolateRef(WHO_BBTB_REF, "h", 50);
    // Clamp tinggi di atas 95 cm ke baris 95 cm
    const refOverHeight = interpolateRef(WHO_BBTB_REF, "h", 110);

    expect(refUnderAge.med).toBe(WHO_TBU_GIRLS[0].med);
    expect(refOverAge.med).toBe(WHO_TBU_GIRLS[WHO_TBU_GIRLS.length - 1].med);
    expect(refUnderHeight.med).toBe(WHO_BBTB_REF[0].med);
    expect(refOverHeight.med).toBe(WHO_BBTB_REF[WHO_BBTB_REF.length - 1].med);
  });
});

describe("whoCalculator — nilai batas SD (-3 SD, -2 SD, median, +2 SD, +3 SD)", () => {
  // Menguji calcZFromRef tepat pada median (0 SD), -2 SD, +2 SD, -3 SD, dan +3 SD
  it("calcZFromRef akurat pada titik batas SD untuk referensi asimetris WHO", () => {
    // Baris referensi BB/U laki-laki usia 12 bulan
    const ref = WHO_BBU_BOYS.find((r) => r.m === 12)!;
    // Lebar 1 SD sisi bawah dan sisi atas median
    const lowSdUnit = (ref.med - ref.sd2n) / 2;
    const highSdUnit = (ref.sd2p - ref.med) / 2;

    expect(calcZFromRef(ref.med, ref)).toBeCloseTo(0, 5);
    expect(calcZFromRef(ref.sd2n, ref)).toBeCloseTo(-2, 5);
    expect(calcZFromRef(ref.sd2p, ref)).toBeCloseTo(2, 5);
    expect(calcZFromRef(ref.med - 3 * lowSdUnit, ref)).toBeCloseTo(-3, 5);
    expect(calcZFromRef(ref.med + 3 * highSdUnit, ref)).toBeCloseTo(3, 5);
  });

  // Menguji titik median (0 SD) lintas usia 0, 6, 12, 18, 24 bulan untuk Laki-laki dan Perempuan
  it("computeWhoAssessment menghasilkan status Normal tepat di median lintas usia & gender", () => {
    // Daftar usia sampel yang diuji
    const ages = [0, 6, 12, 18, 24];

    for (const age of ages) {
      // Baris median laki-laki
      const bbuBoy = WHO_BBU_BOYS.find((r) => r.m === age)!;
      const tbuBoy = WHO_TBU_BOYS.find((r) => r.m === age)!;
      // Hasil skrining laki-laki di median
      const boyResult = computeWhoAssessment({
        ageMonths: age,
        gender: "Laki-laki",
        bb: bbuBoy.med,
        tb: tbuBoy.med,
      });

      expect(boyResult.zBBU).toBe(0);
      expect(boyResult.zTBU).toBe(0);
      expect(boyResult.labelBBU).toBe("Normal");
      expect(boyResult.labelTBU).toBe("Normal");

      // Baris median perempuan
      const bbuGirl = WHO_BBU_GIRLS.find((r) => r.m === age)!;
      const tbuGirl = WHO_TBU_GIRLS.find((r) => r.m === age)!;
      // Hasil skrining perempuan di median
      const girlResult = computeWhoAssessment({
        ageMonths: age,
        gender: "Perempuan",
        bb: bbuGirl.med,
        tb: tbuGirl.med,
      });

      expect(girlResult.zBBU).toBe(0);
      expect(girlResult.zTBU).toBe(0);
      expect(girlResult.labelBBU).toBe("Normal");
      expect(girlResult.labelTBU).toBe("Normal");
    }
  });

  // Menguji klasifikasi batas risiko berat (< -3 SD) untuk seluruh indikator
  it("mengklasifikasikan nilai di bawah -3 SD sebagai risiko berat / sangat pendek", () => {
    // Hasil anak perempuan 24 bulan dengan BB dan TB jauh di bawah -3 SD
    const severeResult = computeWhoAssessment({
      ageMonths: 24,
      gender: "Perempuan",
      bb: 7.0,
      tb: 74.0,
    });

    expect(severeResult.zBBU).toBeLessThan(-3);
    expect(severeResult.zTBU).toBeLessThan(-3);
    expect(severeResult.labelBBU).toBe("Berat sangat kurang (BGM)");
    expect(severeResult.labelTBU).toBe("Risiko sangat pendek");
    expect(severeResult.overallStatus).toBe("Risiko pendek");
  });

  // Menguji klasifikasi batas risiko sedang (-3 SD <= Z < -2 SD)
  it("mengklasifikasikan TB/U di antara -3 SD dan -2 SD sebagai Risiko pendek", () => {
    // Hasil anak perempuan 24 bulan dengan TB 78,0 cm (sesuai kasus mock KMS-04-002)
    const stuntedResult = computeWhoAssessment({
      ageMonths: 24,
      gender: "Perempuan",
      bb: 9.4,
      tb: 78.0,
    });

    expect(stuntedResult.zTBU).toBeLessThan(-2);
    expect(stuntedResult.zTBU).toBeGreaterThan(-3);
    expect(stuntedResult.labelTBU).toContain("Risiko pendek");
    expect(stuntedResult.overallStatus).toBe("Risiko pendek");
  });

  // Menguji klasifikasi zona pantau (-2 SD <= Z < -1.5 SD)
  it("mengklasifikasikan indikator di antara -2 SD dan -1,5 SD sebagai Perlu pantau", () => {
    // Hasil anak perempuan 20 bulan dengan BB sedikit turun di zona pantau
    const watchResult = computeWhoAssessment({
      ageMonths: 20,
      gender: "Perempuan",
      bb: 8.9,
      tb: 80.0,
    });

    expect(watchResult.zBBU).toBeLessThan(-1.5);
    expect(watchResult.zBBU).toBeGreaterThanOrEqual(-2.0);
    expect(watchResult.overallStatus).toBe("Perlu pantau");
  });

  // Menguji klasifikasi batas atas (> +2 SD dan > +3 SD)
  it("mengklasifikasikan nilai di atas +2 SD dan +3 SD secara tepat", () => {
    // Hasil anak laki-laki 12 bulan dengan BB > +2 SD dan TB > +3 SD
    const highResult = computeWhoAssessment({
      ageMonths: 12,
      gender: "Laki-laki",
      bb: 13.5,
      tb: 84.0,
    });

    expect(highResult.zBBU).toBeGreaterThan(2);
    expect(highResult.zTBU).toBeGreaterThan(3);
    expect(highResult.zBBTB).toBeGreaterThan(2);
    expect(highResult.labelBBU).toBe("Risiko berat lebih");
    expect(highResult.labelTBU).toBe("Tinggi");
    expect(highResult.labelBBTB).toBe("Gizi lebih");
    expect(highResult.overallStatus).toBe("Perlu pantau");
  });

  // Menguji perbedaan hasil deterministik antara jenis kelamin Laki-laki dan Perempuan
  it("menghasilkan Z-score berbeda untuk Laki-laki dan Perempuan pada input sama", () => {
    // Input antropometri identik pada usia 12 bulan
    const commonInput = { ageMonths: 12, bb: 9.2, tb: 75.0 };
    // Hasil laki-laki
    const boy = computeWhoAssessment({ ...commonInput, gender: "Laki-laki" });
    // Hasil perempuan
    const girl = computeWhoAssessment({ ...commonInput, gender: "Perempuan" });

    expect(boy.zBBU).not.toBe(girl.zBBU);
    expect(boy.zTBU).not.toBe(girl.zTBU);
    // Reproduksibilitas deterministik penuh
    expect(computeWhoAssessment({ ...commonInput, gender: "Laki-laki" })).toEqual(boy);
  });

  // Menguji kustomisasi ambang batas melalui parameter standards
  it("menghormati konfigurasi ambang batas kustom dari parameter standards", () => {
    // Hasil dengan ambang riskCutoff lebih ketat (-1.0 SD)
    const customResult = computeWhoAssessment({
      ageMonths: 12,
      gender: "Laki-laki",
      bb: 8.5,
      tb: 73.0,
      standards: { riskCutoff: -1.0 },
    });

    expect(customResult.labelTBU).toBe("Risiko pendek (< -1,0 SD)");
    expect(customResult.overallStatus).toBe("Risiko pendek");
  });
});
