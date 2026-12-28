/**
 * Unit test keamanan & validasi input untuk helper `security.ts` dan `validators.ts`.
 * Acuan: docs/context/audit-etika-AI.md (R2 OWASP CSV formula injection & input validation,
 *        R3 UU PDP phone hashing & OTP timing-safe verification),
 *        docs/context/arsitektur-db-api.md (Bagian 3).
 */

import { describe, expect, it } from "vitest";
import {
  buildCsvDocument,
  generateOtpCode,
  hashGuardianPhone,
  hashOtpCode,
  maskPhoneNumber,
  normalizePhone,
  sanitizeCsvCell,
  verifyOtpCode,
} from "./security";
import {
  parseCreateChildPayload,
  parseCreateVisitPayload,
  parseMonthRange,
  parseRequestOtpPayload,
  parseUpdateWhoStandardPayload,
  parseVerifyOtpPayload,
} from "./validators";

describe("security — normalisasi & hashing nomor telepon (konsisten dengan seed.ts)", () => {
  // Menguji normalisasi format +62, 62, spasi, tanda hubung, dan 08 menjadi format 08...
  it("normalizePhone menyamakan format +62, 62, dan 08 dengan spasi/strip", () => {
    expect(normalizePhone("0812-3456-7890")).toBe("081234567890");
    expect(normalizePhone("+62 812 3456 7890")).toBe("081234567890");
    expect(normalizePhone("6281234567890")).toBe("081234567890");
  });

  // Menguji konsistensi hash SHA-256 lintas variasi penulisan nomor yang sama
  it("hashGuardianPhone menghasilkan hash identik untuk variasi format nomor yang sama", () => {
    const hashLocal = hashGuardianPhone("081234567890");
    const hashIntl = hashGuardianPhone("+62 812-3456-7890");
    const hashOther = hashGuardianPhone("081298765432");

    expect(hashLocal).toBe(hashIntl);
    expect(hashLocal).not.toBe(hashOther);
    expect(hashLocal).toHaveLength(64);
  });

  // Menguji penyamaran nomor telepon hanya menyisakan 4 digit akhir
  it("maskPhoneNumber menyamarkan nomor telepon kecuali 4 digit terakhir", () => {
    expect(maskPhoneNumber("+62 812-3456-7890")).toBe("****7890");
    expect(maskPhoneNumber("12")).toBe("****");
  });
});

describe("security — generator, hashing scrypt, & verifikasi timing-safe OTP 6 digit", () => {
  // Menguji format 6 digit kode OTP
  it("generateOtpCode selalu menghasilkan string 6 digit angka", () => {
    for (let i = 0; i < 20; i++) {
      const code = generateOtpCode();
      expect(code).toMatch(/^\d{6}$/);
    }
  });

  // Menguji hashing & verifikasi timing-safe untuk kasus valid, salah kode, beda nomor, dan hash rusak
  it("hashOtpCode & verifyOtpCode memverifikasi OTP secara aman dan menolak kode/hash tidak valid", () => {
    const phoneHash = hashGuardianPhone("081234567890");
    const otherPhoneHash = hashGuardianPhone("081298765432");
    const otp = "482910";
    // Hash tersimpan dengan salt acak
    const storedHash = hashOtpCode(phoneHash, otp);

    expect(storedHash).toContain(":");
    expect(verifyOtpCode(phoneHash, otp, storedHash)).toBe(true);
    expect(verifyOtpCode(phoneHash, "482911", storedHash)).toBe(false);
    expect(verifyOtpCode(otherPhoneHash, otp, storedHash)).toBe(false);
    expect(verifyOtpCode(phoneHash, otp, "invalid-hash-format")).toBe(false);
  });
});

describe("security — sanitasi CSV anti formula injection (OWASP)", () => {
  // Menguji karakter berbahaya =, +, -, @ di awal sel termasuk setelah spasi/tab
  it("sanitizeCsvCell mengawali karakter formula (=, +, -, @) dengan petik tunggal", () => {
    expect(sanitizeCsvCell("=SUM(A1:A5)")).toBe("'=SUM(A1:A5)");
    expect(sanitizeCsvCell("+cmd|' /C calc'!A0")).toBe("'+cmd|' /C calc'!A0");
    expect(sanitizeCsvCell("-2+3")).toBe("'-2+3");
    expect(sanitizeCsvCell("@SUM(1+1)")).toBe("'@SUM(1+1)");
    expect(sanitizeCsvCell("  =HYPERLINK(\"http://evil\")")).toBe(
      "\"'  =HYPERLINK(\"\"http://evil\"\")\""
    );
  });

  // Menguji dokumen CSV lengkap memiliki UTF-8 BOM dan quoting koma dengan benar
  it("buildCsvDocument menyertakan UTF-8 BOM dan menyanitasi seluruh sel", () => {
    const csv = buildCsvDocument(
      ["Nama", "Catatan"],
      [["Ananda A***", "=1+1, berbahaya"]]
    );
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("\"'=1+1, berbahaya\"");
  });
});

describe("validators — validasi ketat payload UU PDP, antropometri, dan OTP", () => {
  // Menguji penolakan pendaftaran balita jika consentGiven bukan true (UU PDP)
  it("parseCreateChildPayload menolak jika consentGiven tidak bernilai true", () => {
    const res = parseCreateChildPayload({
      fullName: "Budi Santoso",
      gender: "L",
      birthDate: "2025-01-10",
      guardianName: "Ibu Ani",
      guardianPhone: "081234567890",
      consentGiven: false,
    });
    expect(res.ok).toBe(false);
  });

  // Menguji penerimaan pendaftaran balita valid dengan consentGiven: true
  it("parseCreateChildPayload menerima payload valid dengan consent UU PDP", () => {
    const res = parseCreateChildPayload({
      fullName: "Budi Santoso",
      gender: "Laki-laki",
      birthDate: "2025-01-10",
      guardianName: "Ibu Ani",
      guardianPhone: "+62 812-3456-7890",
      consentGiven: true,
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.gender).toBe("L");
      expect(res.data.guardianPhone).toBe("081234567890");
    }
  });

  // Menguji penolakan nilai antropometri ekstrem di luar batas wajar
  it("parseCreateVisitPayload menolak berat/tinggi/usia di luar batas wajar", () => {
    const badWeight = parseCreateVisitPayload({
      childId: "child-123",
      ageMonths: 12,
      weightKg: 99,
      heightCm: 75,
    });
    const badHeight = parseCreateVisitPayload({
      childId: "child-123",
      ageMonths: 12,
      weightKg: 9.5,
      heightCm: 10,
    });
    expect(badWeight.ok).toBe(false);
    expect(badHeight.ok).toBe(false);
  });

  // Menguji validasi OTP, nomor telepon, dan parameter filter bulan YYYY-MM
  it("parseRequestOtpPayload, parseVerifyOtpPayload, dan parseMonthRange menolak input tidak valid", () => {
    expect(parseRequestOtpPayload({ phone: "123" }).ok).toBe(false);
    expect(parseVerifyOtpPayload({ phone: "081234567890", code: "12345" }).ok).toBe(false);
    expect(parseVerifyOtpPayload({ phone: "081234567890", code: "123456" }).ok).toBe(true);
    expect(parseMonthRange("2026-13").ok).toBe(false);
    expect(parseMonthRange("2026-12").ok).toBe(true);
  });

  // Menguji validasi ambang WHO (lowThresholdSd tidak boleh > highThresholdSd) & kasus batas CSV tab/newline
  it("parseUpdateWhoStandardPayload menolak ambang terbalik dan sanitizeCsvCell menangani tab/baris baru", () => {
    expect(
      parseUpdateWhoStandardPayload({ lowThresholdSd: 2.0, highThresholdSd: -2.0 }).ok
    ).toBe(false);
    expect(
      parseUpdateWhoStandardPayload({ lowThresholdSd: -2.0, highThresholdSd: 1.0 }).ok
    ).toBe(true);
    expect(sanitizeCsvCell("\t=CMD()")).toBe("'\t=CMD()");
    expect(sanitizeCsvCell("baris 1\nbaris 2")).toBe("\"baris 1\nbaris 2\"");
  });
});
