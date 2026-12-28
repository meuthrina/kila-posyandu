/**
 * Endpoint publik permintaan kode OTP 6 digit KMS Digital (`POST /api/public/kms/request-otp`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2B & 3.5),
 *        docs/context/audit-etika-AI.md (R3 — expiry 5 menit, rate limit, anti-enumeration),
 *        docs/context/changelog-keputusan.md (ADR-005).
 */

import { prisma } from "@/lib/prisma";
import {
  extractClientIp,
  generateOtpCode,
  hashGuardianPhone,
  hashOtpCode,
  isDemoOtpEnabled,
  jsonError,
  jsonOk,
} from "@/lib/security";
import { parseRequestOtpPayload } from "@/lib/validators";

// Batas jendela rate limiting (15 menit), maks permintaan per nomor & IP, dan masa berlaku OTP (5 menit)
const RATE_WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS_PER_PHONE = 5;
const MAX_REQUESTS_PER_IP = 15;
const OTP_EXPIRY_MS = 5 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;

// Membuat OtpChallenge ter-hash di server dengan respons generik anti-enumeration
export async function POST(request: Request): Promise<Response> {
  try {
    // Membaca dan memvalidasi payload JSON
    const body = await request.json().catch(() => null);
    const parsed = parseRequestOtpPayload(body);
    if (!parsed.ok) {
      return jsonError(parsed.error, 400);
    }

    // Hash nomor telepon & alamat IP klien untuk rate limiting
    const phoneHash = hashGuardianPhone(parsed.data.phone);
    const ipAddress = extractClientIp(request);
    const windowStart = new Date(Date.now() - RATE_WINDOW_MS);

    // Hitung jumlah permintaan OTP dalam 15 menit terakhir per nomor dan per IP
    const [phoneReqCount, ipReqCount] = await Promise.all([
      prisma.otpChallenge.count({
        where: { phoneHash, createdAt: { gte: windowStart } },
      }),
      ipAddress !== "unknown"
        ? prisma.otpChallenge.count({
            where: { ipAddress, createdAt: { gte: windowStart } },
          })
        : Promise.resolve(0),
    ]);

    if (phoneReqCount >= MAX_REQUESTS_PER_PHONE || ipReqCount >= MAX_REQUESTS_PER_IP) {
      return jsonError(
        "Terlalu banyak permintaan kode OTP. Silakan coba kembali dalam beberapa menit.",
        429
      );
    }

    // Membuat kode OTP 6 digit & menyimpannya dalam bentuk hash scrypt + masa berlaku 5 menit
    const otpCode = generateOtpCode();
    const codeHash = hashOtpCode(phoneHash, otpCode);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);

    await prisma.otpChallenge.create({
      data: {
        phoneHash,
        codeHash,
        expiresAt,
        attempts: 0,
        maxAttempts: OTP_MAX_ATTEMPTS,
        ipAddress,
      },
    });

    // Respons generik seragam (tidak membocorkan apakah nomor terdaftar atau tidak)
    const responsePayload: {
      message: string;
      expiresInSeconds: number;
      demoOtp?: string;
    } = {
      message:
        "Jika nomor telepon terdaftar di Posyandu, kode OTP 6 digit telah disiapkan dan berlaku selama 5 menit.",
      expiresInSeconds: Math.floor(OTP_EXPIRY_MS / 1000),
    };

    // Hanya kembalikan demoOtp saat non-production atau flag KILA_DEMO_OTP_MODE aktif
    if (isDemoOtpEnabled()) {
      responsePayload.demoOtp = otpCode;
    }

    return jsonOk(responsePayload);
  } catch {
    return jsonError("Gagal memproses permintaan OTP.", 500);
  }
}
