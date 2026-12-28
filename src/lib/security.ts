/**
 * Helper keamanan server: normalisasi & hash nomor telepon, OTP 6 digit (scrypt + timingSafeEqual),
 * sanitasi CSV anti formula-injection, serta respons JSON seragam untuk REST API KILA.
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 3),
 *        docs/context/audit-etika-AI.md (R2 OWASP CSV & R3 UU PDP/OTP anti-enumeration),
 *        docs/context/changelog-keputusan.md (ADR-005).
 */

import {
  createHash,
  randomBytes,
  randomInt,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

// Panjang kunci turunan scrypt (dalam byte) untuk penyimpanan hash OTP
const OTP_KEY_LENGTH = 32;

// Normalisasi nomor telepon Indonesia menjadi format digit lokal berawalan "0"
export function normalizePhone(phone: string): string {
  // Hapus seluruh karakter non-digit
  const digits = phone.replace(/\D/g, "");
  // Ubah awalan kode negara Indonesia 62 menjadi 0 agar konsisten dengan seed & form lokal
  if (digits.startsWith("62")) {
    return `0${digits.slice(2)}`;
  }
  return digits;
}

// Menghasilkan hash SHA-256 deterministik dari nomor telepon wali untuk lookup KMS tanpa eksposur nomor asli
export function hashGuardianPhone(phone: string): string {
  // Nomor telepon dalam format digit ternormalisasi
  const normalized = normalizePhone(phone);
  return createHash("sha256")
    .update(`kila-phone:${normalized}`)
    .digest("hex");
}

// Menghasilkan kode OTP 6 digit secara kriptografis (000000–999999)
export function generateOtpCode(): string {
  // Angka acak kriptografis 6 digit
  const code = randomInt(0, 1_000_000);
  return String(code).padStart(6, "0");
}

// Melakukan hashing kode OTP memakai scrypt + salt acak terikat pada phoneHash
export function hashOtpCode(phoneHash: string, otp: string): string {
  // Salt acak 16 byte per tantangan OTP
  const salt = randomBytes(16).toString("hex");
  // Kunci turunan scrypt dari kombinasi phoneHash dan kode OTP
  const derived = scryptSync(`${phoneHash}:${otp}`, salt, OTP_KEY_LENGTH).toString("hex");
  return `${salt}:${derived}`;
}

// Memverifikasi kode OTP secara timing-safe terhadap format hash "salt:derivedHex"
export function verifyOtpCode(
  phoneHash: string,
  otp: string,
  storedHash: string
): boolean {
  // Pisahkan salt dan hash heksadesimal
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;

  try {
    // Buffer hash tersimpan dan buffer hash kandidat
    const expectedBuf = Buffer.from(expectedHex, "hex");
    const candidateBuf = scryptSync(`${phoneHash}:${otp}`, salt, expectedBuf.length);
    if (expectedBuf.length !== candidateBuf.length) return false;
    return timingSafeEqual(expectedBuf, candidateBuf);
  } catch {
    return false;
  }
}

// Menentukan apakah mode demo OTP (mengembalikan demoOtp di respons) diizinkan
export function isDemoOtpEnabled(): boolean {
  return (
    process.env.NODE_ENV !== "production" ||
    process.env.KILA_DEMO_OTP_MODE === "true"
  );
}

// Mengekstrak alamat IP klien dari header proxy standar untuk rate limiting
export function extractClientIp(request: Request): string {
  // Prioritaskan x-forwarded-for (Vercel/reverse proxy), fallback x-real-ip
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const firstIp = forwarded.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "unknown";
}

// Menyanitasi satu sel CSV dari formula injection (=, +, -, @, tab, CR) & mengutip RFC 4180
export function sanitizeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  // Konversi nilai menjadi string bersih
  const raw = String(value);
  // Deteksi karakter pemicu formula spreadsheet di awal sel (termasuk setelah spasi/tab)
  const trimmedStart = raw.replace(/^[\s\t\r]+/, "");
  const isFormulaRisk =
    trimmedStart.length > 0 &&
    ["=", "+", "-", "@"].includes(trimmedStart[0]);
  // Awali dengan tanda petik tunggal bila berisiko formula injection
  const safeValue = isFormulaRisk ? `'${raw}` : raw;

  // Bungkus tanda kutip ganda bila mengandung koma, kutip ganda, atau baris baru
  if (/[",\r\n]/.test(safeValue)) {
    return `"${safeValue.replace(/"/g, '""')}"`;
  }
  return safeValue;
}

// Menyusun dokumen CSV lengkap dengan UTF-8 BOM (agar ramah Excel Indonesia) & sel tersanitasi
export function buildCsvDocument(headers: string[], rows: unknown[][]): string {
  // Baris header tersanitasi
  const headerLine = headers.map((h) => sanitizeCsvCell(h)).join(",");
  // Baris data tersanitasi
  const dataLines = rows.map((row) =>
    row.map((cell) => sanitizeCsvCell(cell)).join(",")
  );
  return `\uFEFF${[headerLine, ...dataLines].join("\r\n")}`;
}

// Membuat respons JSON sukses dengan header no-store agar data API tidak ter-cache publik
export function jsonOk<T>(data: T, status = 200): Response {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

// Membuat respons JSON error seragam dengan status HTTP eksplisit
export function jsonError(
  message: string,
  status: number,
  details?: unknown
): Response {
  // Payload error standar API KILA
  const body = details !== undefined ? { error: message, details } : { error: message };
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

// Menyamarkan nomor telepon untuk tampilan log/metadata aman (hanya 4 digit terakhir)
export function maskPhoneNumber(phone: string): string {
  // Digit bersih nomor telepon
  const digits = normalizePhone(phone);
  if (digits.length < 4) return "****";
  return `****${digits.slice(-4)}`;
}
