/**
 * Endpoint publik verifikasi kode OTP 6 digit KMS Digital (`POST /api/public/kms/verify-otp`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2B & 3.5),
 *        docs/context/audit-etika-AI.md (R1 disclaimer WHO non-AI, R3 masking & anti-enumeration),
 *        docs/context/changelog-keputusan.md (ADR-005).
 */

import { prisma } from "@/lib/prisma";
import {
  hashGuardianPhone,
  jsonError,
  jsonOk,
  verifyOtpCode,
} from "@/lib/security";
import { parseVerifyOtpPayload } from "@/lib/validators";

// Pesan error seragam agar tidak membocorkan status registrasi nomor telepon
const GENERIC_OTP_ERROR =
  "Kode OTP tidak valid, telah kedaluwarsa, atau melebihi batas percobaan.";

// Disclaimer klinis wajib untuk setiap hasil skrining antropometri WHO (Permenkes No. 2/2020)
const WHO_SCREENING_DISCLAIMER =
  "Hasil kalkulasi Z-score berdasarkan kurva standar antropometri WHO (Permenkes RI No. 2 Tahun 2020) merupakan indikasi skrining awal, BUKAN diagnosis medis final. Konfirmasikan hasil dengan Bidan Desa atau Dokter Puskesmas.";

// Memverifikasi OTP 6 digit dan mengembalikan riwayat KMS balita secara tersamarkan
export async function POST(request: Request): Promise<Response> {
  try {
    // Membaca dan memvalidasi payload JSON
    const body = await request.json().catch(() => null);
    const parsed = parseVerifyOtpPayload(body);
    if (!parsed.ok) {
      return jsonError(parsed.error, 400);
    }

    // Hash nomor telepon untuk lookup challenge terbaru yang belum dikonsumsi
    const phoneHash = hashGuardianPhone(parsed.data.phone);
    const challenge = await prisma.otpChallenge.findFirst({
      where: {
        phoneHash,
        consumedAt: null,
      },
      orderBy: { createdAt: "desc" },
    });

    if (!challenge) {
      return jsonError(GENERIC_OTP_ERROR, 400);
    }

    // Tolak jika sudah kedaluwarsa atau batas percobaan tercapai
    if (challenge.expiresAt < new Date() || challenge.attempts >= challenge.maxAttempts) {
      return jsonError(GENERIC_OTP_ERROR, 400);
    }

    // Verifikasi kode OTP secara timing-safe
    const isValid = verifyOtpCode(phoneHash, parsed.data.code, challenge.codeHash);
    if (!isValid) {
      await prisma.otpChallenge.update({
        where: { id: challenge.id },
        data: { attempts: { increment: 1 } },
      });
      return jsonError(GENERIC_OTP_ERROR, 400);
    }

    // Tandai challenge sudah dipakai agar tidak dapat digunakan ulang (replay protection)
    await prisma.otpChallenge.update({
      where: { id: challenge.id },
      data: { consumedAt: new Date() },
    });

    // Ambil data balita terkait HANYA kolom tersamarkan (tanpa fullName & tanpa nomor asli)
    const children = await prisma.child.findMany({
      where: { guardianPhoneHash: phoneHash },
      orderBy: { birthDate: "desc" },
      select: {
        id: true,
        kmsCode: true,
        maskedName: true,
        gender: true,
        birthDate: true,
        guardianPhoneLast4: true,
        allergies: true,
        posyandu: {
          select: {
            id: true,
            name: true,
            kelurahan: true,
            city: true,
          },
        },
        visits: {
          orderBy: { visitDate: "desc" },
          select: {
            id: true,
            visitDate: true,
            ageMonths: true,
            weightKg: true,
            heightCm: true,
            headCircCm: true,
            muacCm: true,
            zBbu: true,
            zTbu: true,
            zBbtb: true,
            statusBbu: true,
            statusTbu: true,
            statusBbtb: true,
            whoVersion: true,
            givenItems: true,
          },
        },
      },
    });

    return jsonOk({
      data: {
        children,
        disclaimer: WHO_SCREENING_DISCLAIMER,
      },
    });
  } catch {
    return jsonError("Gagal memverifikasi kode OTP.", 500);
  }
}
