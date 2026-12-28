/**
 * Validator payload & query parameter TypeScript ketat untuk seluruh REST API KILA.
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2 & 3.2),
 *        docs/context/audit-etika-AI.md (R1 rentang antropometri wajar, R2 OWASP, R3 UU PDP consent).
 */

import {
  ChildGender,
  HowItWorksAudience,
  ReferralStatus,
  ScheduleStatus,
  StockCategory,
} from "@prisma/client";
import { normalizePhone } from "./security";

// Tipe hasil validasi seragam
export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

// Memeriksa apakah nilai bertipe object biasa (non-null, non-array)
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Membaca string wajib dengan batas panjang minimum & maksimum
function readRequiredString(
  obj: Record<string, unknown>,
  key: string,
  label: string,
  minLen = 1,
  maxLen = 200
): ValidationResult<string> {
  const val = obj[key];
  if (typeof val !== "string") {
    return { ok: false, error: `${label} wajib berupa teks.` };
  }
  const trimmed = val.trim();
  if (trimmed.length < minLen || trimmed.length > maxLen) {
    return {
      ok: false,
      error: `${label} harus terdiri dari ${minLen}–${maxLen} karakter.`,
    };
  }
  return { ok: true, data: trimmed };
}

// Membaca string opsional dengan batas panjang maksimum
function readOptionalString(
  obj: Record<string, unknown>,
  key: string,
  maxLen = 500
): ValidationResult<string | null> {
  const val = obj[key];
  if (val === undefined || val === null || val === "") {
    return { ok: true, data: null };
  }
  if (typeof val !== "string") {
    return { ok: false, error: `Field ${key} harus berupa teks.` };
  }
  const trimmed = val.trim();
  if (trimmed.length > maxLen) {
    return { ok: false, error: `Field ${key} maksimal ${maxLen} karakter.` };
  }
  return { ok: true, data: trimmed.length > 0 ? trimmed : null };
}

// Membaca angka finite dalam rentang batas wajar
function readNumberInRange(
  obj: Record<string, unknown>,
  key: string,
  label: string,
  min: number,
  max: number
): ValidationResult<number> {
  const raw = obj[key];
  const num = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(num) || num < min || num > max) {
    return {
      ok: false,
      error: `${label} harus berupa angka antara ${min} hingga ${max}.`,
    };
  }
  return { ok: true, data: num };
}

// Membaca tanggal valid dari ISO string
function readValidDate(
  obj: Record<string, unknown>,
  key: string,
  label: string
): ValidationResult<Date> {
  const val = obj[key];
  if (typeof val !== "string" || val.trim().length === 0) {
    return { ok: false, error: `${label} wajib diisi (format tanggal ISO).` };
  }
  const parsed = new Date(val);
  if (Number.isNaN(parsed.getTime())) {
    return { ok: false, error: `${label} tidak valid.` };
  }
  return { ok: true, data: parsed };
}

// Memvalidasi filter query bulan berformat YYYY-MM (opsional)
export function parseMonthRange(
  monthParam: string | null
): ValidationResult<{ start: Date; end: Date } | null> {
  if (!monthParam) return { ok: true, data: null };
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(monthParam)) {
    return { ok: false, error: "Parameter month harus berformat YYYY-MM." };
  }
  // Memecah tahun dan bulan dari string tervalidasi
  const [yearStr, monthStr] = monthParam.split("-");
  const year = Number(yearStr);
  const monthIdx = Number(monthStr) - 1;
  const start = new Date(Date.UTC(year, monthIdx, 1, 0, 0, 0));
  const end = new Date(Date.UTC(year, monthIdx + 1, 1, 0, 0, 0));
  return { ok: true, data: { start, end } };
}

// Validasi payload permintaan OTP KMS Digital publik
export function parseRequestOtpPayload(
  body: unknown
): ValidationResult<{ phone: string }> {
  if (!isRecord(body)) return { ok: false, error: "Payload JSON tidak valid." };
  const phoneRes = readRequiredString(body, "phone", "Nomor telepon", 8, 20);
  if (!phoneRes.ok) return phoneRes;
  const normalized = normalizePhone(phoneRes.data);
  if (!/^0\d{8,14}$/.test(normalized)) {
    return { ok: false, error: "Format nomor telepon tidak valid." };
  }
  return { ok: true, data: { phone: normalized } };
}

// Validasi payload verifikasi OTP 6 digit KMS Digital publik
export function parseVerifyOtpPayload(
  body: unknown
): ValidationResult<{ phone: string; code: string }> {
  const phoneCheck = parseRequestOtpPayload(body);
  if (!phoneCheck.ok) return phoneCheck;
  const obj = body as Record<string, unknown>;
  const codeRes = readRequiredString(obj, "code", "Kode OTP", 6, 6);
  if (!codeRes.ok || !/^\d{6}$/.test(codeRes.data)) {
    return { ok: false, error: "Kode OTP harus berupa 6 digit angka." };
  }
  return { ok: true, data: { phone: phoneCheck.data.phone, code: codeRes.data } };
}

// Validasi payload pendaftaran balita baru oleh Kader (wajib consentGiven === true sesuai UU PDP)
export function parseCreateChildPayload(body: unknown): ValidationResult<{
  fullName: string;
  gender: ChildGender;
  birthDate: Date;
  guardianName: string;
  guardianPhone: string;
  allergies: string | null;
  consentGiven: true;
  consentTextVersion: string;
}> {
  if (!isRecord(body)) return { ok: false, error: "Payload JSON tidak valid." };

  const fullName = readRequiredString(body, "fullName", "Nama lengkap balita", 2, 120);
  if (!fullName.ok) return fullName;

  // Normalisasi gender menerima "L"/"P" maupun "Laki-laki"/"Perempuan"
  const rawGender = typeof body.gender === "string" ? body.gender.trim() : "";
  const gender: ChildGender | null =
    rawGender === "L" || rawGender === "Laki-laki"
      ? ChildGender.L
      : rawGender === "P" || rawGender === "Perempuan"
        ? ChildGender.P
        : null;
  if (!gender) {
    return { ok: false, error: "Jenis kelamin balita wajib L (Laki-laki) atau P (Perempuan)." };
  }

  const birthDate = readValidDate(body, "birthDate", "Tanggal lahir");
  if (!birthDate.ok) return birthDate;

  const guardianName = readRequiredString(body, "guardianName", "Nama orang tua/wali", 2, 120);
  if (!guardianName.ok) return guardianName;

  const phoneCheck = parseRequestOtpPayload({ phone: body.guardianPhone });
  if (!phoneCheck.ok) {
    return { ok: false, error: "Nomor telepon orang tua/wali tidak valid." };
  }

  const allergies = readOptionalString(body, "allergies", 300);
  if (!allergies.ok) return allergies;

  // Wajib persetujuan eksplisit UU PDP No. 27 Tahun 2022
  if (body.consentGiven !== true) {
    return {
      ok: false,
      error: "Persetujuan eksplisit orang tua/wali (UU PDP) wajib dicentang sebelum menyimpan data balita.",
    };
  }

  const versionOpt = readOptionalString(body, "consentTextVersion", 60);
  if (!versionOpt.ok) return versionOpt;

  return {
    ok: true,
    data: {
      fullName: fullName.data,
      gender,
      birthDate: birthDate.data,
      guardianName: guardianName.data,
      guardianPhone: phoneCheck.data.phone,
      allergies: allergies.data,
      consentGiven: true,
      consentTextVersion: versionOpt.data ?? "UU-PDP-2022-v1",
    },
  };
}

// Validasi payload kunjungan Sekali Catat (antropometri dalam batas wajar + clientMutationId)
export function parseCreateVisitPayload(body: unknown): ValidationResult<{
  childId: string;
  clientMutationId: string | null;
  visitDate: Date;
  ageMonths: number;
  weightKg: number;
  heightCm: number;
  headCircCm: number | null;
  muacCm: number | null;
  givenItems: string[];
  notes: string | null;
}> {
  if (!isRecord(body)) return { ok: false, error: "Payload JSON tidak valid." };

  const childId = readRequiredString(body, "childId", "ID Balita", 3, 100);
  if (!childId.ok) return childId;

  const clientMutationId = readOptionalString(body, "clientMutationId", 120);
  if (!clientMutationId.ok) return clientMutationId;

  // Tanggal kunjungan opsional (default hari ini jika tidak dikirim)
  const visitDate =
    body.visitDate !== undefined && body.visitDate !== null && body.visitDate !== ""
      ? readValidDate(body, "visitDate", "Tanggal kunjungan")
      : { ok: true as const, data: new Date() };
  if (!visitDate.ok) return visitDate;

  const ageMonths = readNumberInRange(body, "ageMonths", "Usia (bulan)", 0, 60);
  if (!ageMonths.ok) return ageMonths;

  const weightKg = readNumberInRange(body, "weightKg", "Berat badan (kg)", 1.5, 35);
  if (!weightKg.ok) return weightKg;

  const heightCm = readNumberInRange(body, "heightCm", "Tinggi/panjang badan (cm)", 40, 130);
  if (!heightCm.ok) return heightCm;

  // Lingkar kepala opsional (25–65 cm)
  let headCircCm: number | null = null;
  if (body.headCircCm !== undefined && body.headCircCm !== null && body.headCircCm !== "") {
    const hc = readNumberInRange(body, "headCircCm", "Lingkar kepala (cm)", 25, 65);
    if (!hc.ok) return hc;
    headCircCm = hc.data;
  }

  // Lingkar lengan atas / LiLA opsional (8–28 cm)
  let muacCm: number | null = null;
  if (body.muacCm !== undefined && body.muacCm !== null && body.muacCm !== "") {
    const muac = readNumberInRange(body, "muacCm", "LiLA (cm)", 8, 28);
    if (!muac.ok) return muac;
    muacCm = muac.data;
  }

  // Daftar imunisasi/vitamin yang diberikan
  let givenItems: string[] = [];
  if (body.givenItems !== undefined) {
    if (!Array.isArray(body.givenItems)) {
      return { ok: false, error: "givenItems harus berupa daftar teks." };
    }
    givenItems = body.givenItems
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim())
      .filter((item) => item.length > 0 && item.length <= 120)
      .slice(0, 20);
  }

  const notes = readOptionalString(body, "notes", 500);
  if (!notes.ok) return notes;

  return {
    ok: true,
    data: {
      childId: childId.data,
      clientMutationId: clientMutationId.data,
      visitDate: visitDate.data,
      ageMonths: Math.round(ageMonths.data),
      weightKg: Number(weightKg.data.toFixed(2)),
      heightCm: Number(heightCm.data.toFixed(1)),
      headCircCm: headCircCm !== null ? Number(headCircCm.toFixed(1)) : null,
      muacCm: muacCm !== null ? Number(muacCm.toFixed(1)) : null,
      givenItems,
      notes: notes.data,
    },
  };
}

// Validasi payload tambah stok Posyandu oleh Kader dari MasterStock
export function parseCreateKaderStockPayload(body: unknown): ValidationResult<{
  masterStockId: string;
  quantity: number;
  lowThreshold: number;
}> {
  if (!isRecord(body)) return { ok: false, error: "Payload JSON tidak valid." };
  const masterStockId = readRequiredString(body, "masterStockId", "Master stok", 3, 100);
  if (!masterStockId.ok) return masterStockId;
  const quantity = readNumberInRange(body, "quantity", "Jumlah stok", 0, 100000);
  if (!quantity.ok) return quantity;
  const lowThreshold =
    body.lowThreshold !== undefined
      ? readNumberInRange(body, "lowThreshold", "Ambang batas stok rendah", 0, 10000)
      : { ok: true as const, data: 10 };
  if (!lowThreshold.ok) return lowThreshold;

  return {
    ok: true,
    data: {
      masterStockId: masterStockId.data,
      quantity: Math.round(quantity.data),
      lowThreshold: Math.round(lowThreshold.data),
    },
  };
}

// Validasi payload ubah jumlah/ambang stok Posyandu oleh Kader
export function parseUpdateKaderStockPayload(body: unknown): ValidationResult<{
  quantity?: number;
  lowThreshold?: number;
}> {
  if (!isRecord(body)) return { ok: false, error: "Payload JSON tidak valid." };
  const out: { quantity?: number; lowThreshold?: number } = {};
  if (body.quantity !== undefined) {
    const q = readNumberInRange(body, "quantity", "Jumlah stok", 0, 100000);
    if (!q.ok) return q;
    out.quantity = Math.round(q.data);
  }
  if (body.lowThreshold !== undefined) {
    const lt = readNumberInRange(body, "lowThreshold", "Ambang batas stok rendah", 0, 10000);
    if (!lt.ok) return lt;
    out.lowThreshold = Math.round(lt.data);
  }
  if (out.quantity === undefined && out.lowThreshold === undefined) {
    return { ok: false, error: "Minimal quantity atau lowThreshold harus diisi." };
  }
  return { ok: true, data: out };
}

// Validasi payload buat jadwal Posyandu
export function parseCreateSchedulePayload(body: unknown): ValidationResult<{
  title: string;
  eventDate: Date;
  startTime: string;
  endTime: string;
  location: string;
  notes: string | null;
  status: ScheduleStatus;
}> {
  if (!isRecord(body)) return { ok: false, error: "Payload JSON tidak valid." };
  const title = readRequiredString(body, "title", "Judul kegiatan", 3, 160);
  if (!title.ok) return title;
  const eventDate = readValidDate(body, "eventDate", "Tanggal kegiatan");
  if (!eventDate.ok) return eventDate;
  const startTime = readRequiredString(body, "startTime", "Jam mulai", 4, 20);
  if (!startTime.ok) return startTime;
  const endTime = readRequiredString(body, "endTime", "Jam selesai", 4, 20);
  if (!endTime.ok) return endTime;
  const location = readRequiredString(body, "location", "Lokasi", 3, 200);
  if (!location.ok) return location;
  const notes = readOptionalString(body, "notes", 500);
  if (!notes.ok) return notes;

  const rawStatus = typeof body.status === "string" ? body.status : "TERJADWAL";
  const status = Object.values(ScheduleStatus).includes(rawStatus as ScheduleStatus)
    ? (rawStatus as ScheduleStatus)
    : ScheduleStatus.TERJADWAL;

  return {
    ok: true,
    data: {
      title: title.data,
      eventDate: eventDate.data,
      startTime: startTime.data,
      endTime: endTime.data,
      location: location.data,
      notes: notes.data,
      status,
    },
  };
}

// Validasi payload ubah jadwal Posyandu (parsial)
export function parseUpdateSchedulePayload(body: unknown): ValidationResult<{
  title?: string;
  eventDate?: Date;
  startTime?: string;
  endTime?: string;
  location?: string;
  notes?: string | null;
  status?: ScheduleStatus;
}> {
  if (!isRecord(body)) return { ok: false, error: "Payload JSON tidak valid." };
  const out: {
    title?: string;
    eventDate?: Date;
    startTime?: string;
    endTime?: string;
    location?: string;
    notes?: string | null;
    status?: ScheduleStatus;
  } = {};

  if (body.title !== undefined) {
    const r = readRequiredString(body, "title", "Judul kegiatan", 3, 160);
    if (!r.ok) return r;
    out.title = r.data;
  }
  if (body.eventDate !== undefined) {
    const r = readValidDate(body, "eventDate", "Tanggal kegiatan");
    if (!r.ok) return r;
    out.eventDate = r.data;
  }
  if (body.startTime !== undefined) {
    const r = readRequiredString(body, "startTime", "Jam mulai", 4, 20);
    if (!r.ok) return r;
    out.startTime = r.data;
  }
  if (body.endTime !== undefined) {
    const r = readRequiredString(body, "endTime", "Jam selesai", 4, 20);
    if (!r.ok) return r;
    out.endTime = r.data;
  }
  if (body.location !== undefined) {
    const r = readRequiredString(body, "location", "Lokasi", 3, 200);
    if (!r.ok) return r;
    out.location = r.data;
  }
  if (body.notes !== undefined) {
    const r = readOptionalString(body, "notes", 500);
    if (!r.ok) return r;
    out.notes = r.data;
  }
  if (body.status !== undefined) {
    if (!Object.values(ScheduleStatus).includes(body.status as ScheduleStatus)) {
      return { ok: false, error: "Status jadwal tidak valid." };
    }
    out.status = body.status as ScheduleStatus;
  }
  return { ok: true, data: out };
}

// Validasi payload buat rujukan oleh Admin Puskesmas
export function parseCreateReferralPayload(body: unknown): ValidationResult<{
  childId: string;
  visitId: string | null;
  reason: string;
  targetFacility: string;
  notes: string | null;
}> {
  if (!isRecord(body)) return { ok: false, error: "Payload JSON tidak valid." };
  const childId = readRequiredString(body, "childId", "ID Balita", 3, 100);
  if (!childId.ok) return childId;
  const visitId = readOptionalString(body, "visitId", 100);
  if (!visitId.ok) return visitId;
  const reason = readRequiredString(body, "reason", "Alasan rujukan", 5, 300);
  if (!reason.ok) return reason;
  const targetFacility = readRequiredString(body, "targetFacility", "Faskes tujuan", 3, 150);
  if (!targetFacility.ok) return targetFacility;
  const notes = readOptionalString(body, "notes", 500);
  if (!notes.ok) return notes;

  return {
    ok: true,
    data: {
      childId: childId.data,
      visitId: visitId.data,
      reason: reason.data,
      targetFacility: targetFacility.data,
      notes: notes.data,
    },
  };
}

// Validasi payload update status rujukan oleh Admin Puskesmas
export function parseUpdateReferralPayload(body: unknown): ValidationResult<{
  status?: ReferralStatus;
  notes?: string | null;
  targetFacility?: string;
}> {
  if (!isRecord(body)) return { ok: false, error: "Payload JSON tidak valid." };
  const out: { status?: ReferralStatus; notes?: string | null; targetFacility?: string } = {};
  if (body.status !== undefined) {
    if (!Object.values(ReferralStatus).includes(body.status as ReferralStatus)) {
      return { ok: false, error: "Status rujukan harus OPEN, FOLLOWED_UP, atau CLOSED." };
    }
    out.status = body.status as ReferralStatus;
  }
  if (body.notes !== undefined) {
    const r = readOptionalString(body, "notes", 500);
    if (!r.ok) return r;
    out.notes = r.data;
  }
  if (body.targetFacility !== undefined) {
    const r = readRequiredString(body, "targetFacility", "Faskes tujuan", 3, 150);
    if (!r.ok) return r;
    out.targetFacility = r.data;
  }
  return { ok: true, data: out };
}

// Validasi payload buat Posyandu baru oleh Admin
export function parseCreatePosyanduPayload(body: unknown): ValidationResult<{
  code: string;
  name: string;
  rw: string;
  kelurahan: string;
  kecamatan: string;
  city: string;
  address: string;
  isActive: boolean;
}> {
  if (!isRecord(body)) return { ok: false, error: "Payload JSON tidak valid." };
  const code = readRequiredString(body, "code", "Kode Posyandu", 3, 40);
  if (!code.ok) return code;
  const name = readRequiredString(body, "name", "Nama Posyandu", 3, 140);
  if (!name.ok) return name;
  const rw = readRequiredString(body, "rw", "RW", 1, 20);
  if (!rw.ok) return rw;
  const kelurahan = readRequiredString(body, "kelurahan", "Kelurahan", 2, 100);
  if (!kelurahan.ok) return kelurahan;
  const kecamatan = readRequiredString(body, "kecamatan", "Kecamatan", 2, 100);
  if (!kecamatan.ok) return kecamatan;
  const city = readRequiredString(body, "city", "Kota/Kabupaten", 2, 100);
  if (!city.ok) return city;
  const address = readRequiredString(body, "address", "Alamat", 5, 250);
  if (!address.ok) return address;
  const isActive = typeof body.isActive === "boolean" ? body.isActive : true;

  return {
    ok: true,
    data: {
      code: code.data.toUpperCase(),
      name: name.data,
      rw: rw.data,
      kelurahan: kelurahan.data,
      kecamatan: kecamatan.data,
      city: city.data,
      address: address.data,
      isActive,
    },
  };
}

// Validasi payload buat MasterStock baru oleh Admin
export function parseCreateMasterStockPayload(body: unknown): ValidationResult<{
  code: string;
  name: string;
  category: StockCategory;
  unit: string;
  minAgeMonths: number | null;
  description: string | null;
  isActive: boolean;
}> {
  if (!isRecord(body)) return { ok: false, error: "Payload JSON tidak valid." };
  const code = readRequiredString(body, "code", "Kode master stok", 2, 40);
  if (!code.ok) return code;
  const name = readRequiredString(body, "name", "Nama stok", 2, 140);
  if (!name.ok) return name;
  if (!Object.values(StockCategory).includes(body.category as StockCategory)) {
    return { ok: false, error: "Kategori stok wajib VAKSIN, VITAMIN, atau OBAT." };
  }
  const unit = readRequiredString(body, "unit", "Satuan", 1, 40);
  if (!unit.ok) return unit;
  let minAgeMonths: number | null = null;
  if (body.minAgeMonths !== undefined && body.minAgeMonths !== null && body.minAgeMonths !== "") {
    const r = readNumberInRange(body, "minAgeMonths", "Usia minimal (bulan)", 0, 60);
    if (!r.ok) return r;
    minAgeMonths = Math.round(r.data);
  }
  const description = readOptionalString(body, "description", 400);
  if (!description.ok) return description;
  const isActive = typeof body.isActive === "boolean" ? body.isActive : true;

  return {
    ok: true,
    data: {
      code: code.data.toUpperCase(),
      name: name.data,
      category: body.category as StockCategory,
      unit: unit.data,
      minAgeMonths,
      description: description.data,
      isActive,
    },
  };
}

// Validasi payload buat artikel Literasi oleh Admin
export function parseCreateArticlePayload(body: unknown): ValidationResult<{
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  content: string;
  referenceSource: string | null;
  isPublished: boolean;
}> {
  if (!isRecord(body)) return { ok: false, error: "Payload JSON tidak valid." };
  const title = readRequiredString(body, "title", "Judul artikel", 5, 200);
  if (!title.ok) return title;
  const rawSlug =
    typeof body.slug === "string" && body.slug.trim().length > 0
      ? body.slug.trim()
      : title.data
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "");
  if (!/^[a-z0-9-]{3,160}$/.test(rawSlug)) {
    return { ok: false, error: "Slug artikel hanya boleh huruf kecil, angka, dan tanda hubung." };
  }
  const category = readRequiredString(body, "category", "Kategori", 2, 80);
  if (!category.ok) return category;
  const excerpt = readRequiredString(body, "excerpt", "Ringkasan", 10, 400);
  if (!excerpt.ok) return excerpt;
  const content = readRequiredString(body, "content", "Isi artikel", 20, 15000);
  if (!content.ok) return content;
  const referenceSource = readOptionalString(body, "referenceSource", 250);
  if (!referenceSource.ok) return referenceSource;
  const isPublished = typeof body.isPublished === "boolean" ? body.isPublished : false;

  return {
    ok: true,
    data: {
      slug: rawSlug,
      title: title.data,
      category: category.data,
      excerpt: excerpt.data,
      content: content.data,
      referenceSource: referenceSource.data,
      isPublished,
    },
  };
}

// Validasi payload buat tahapan Cara Kerja oleh Admin
export function parseCreateHowItWorksPayload(body: unknown): ValidationResult<{
  stepOrder: number;
  title: string;
  description: string;
  audience: HowItWorksAudience;
  isActive: boolean;
}> {
  if (!isRecord(body)) return { ok: false, error: "Payload JSON tidak valid." };
  const stepOrder = readNumberInRange(body, "stepOrder", "Urutan langkah", 1, 99);
  if (!stepOrder.ok) return stepOrder;
  const title = readRequiredString(body, "title", "Judul langkah", 3, 160);
  if (!title.ok) return title;
  const description = readRequiredString(body, "description", "Deskripsi langkah", 10, 600);
  if (!description.ok) return description;
  if (!Object.values(HowItWorksAudience).includes(body.audience as HowItWorksAudience)) {
    return { ok: false, error: "Audiens wajib PUBLIK, KADER, atau PUSKESMAS." };
  }
  const isActive = typeof body.isActive === "boolean" ? body.isActive : true;

  return {
    ok: true,
    data: {
      stepOrder: Math.round(stepOrder.data),
      title: title.data,
      description: description.data,
      audience: body.audience as HowItWorksAudience,
      isActive,
    },
  };
}

// Validasi payload pembaruan ambang batas Standar WHO oleh Admin
export function parseUpdateWhoStandardPayload(body: unknown): ValidationResult<{
  version?: string;
  lowThresholdSd?: number;
  highThresholdSd?: number;
  label?: string;
  note?: string;
}> {
  if (!isRecord(body)) return { ok: false, error: "Payload JSON tidak valid." };
  const out: {
    version?: string;
    lowThresholdSd?: number;
    highThresholdSd?: number;
    label?: string;
    note?: string;
  } = {};

  if (body.version !== undefined) {
    const r = readRequiredString(body, "version", "Versi referensi", 3, 120);
    if (!r.ok) return r;
    out.version = r.data;
  }
  if (body.lowThresholdSd !== undefined) {
    const r = readNumberInRange(body, "lowThresholdSd", "Ambang bawah SD", -5, 5);
    if (!r.ok) return r;
    out.lowThresholdSd = r.data;
  }
  if (body.highThresholdSd !== undefined) {
    const r = readNumberInRange(body, "highThresholdSd", "Ambang atas SD", -5, 5);
    if (!r.ok) return r;
    out.highThresholdSd = r.data;
  }
  if (
    out.lowThresholdSd !== undefined &&
    out.highThresholdSd !== undefined &&
    out.lowThresholdSd > out.highThresholdSd
  ) {
    return { ok: false, error: "Ambang bawah SD tidak boleh lebih besar dari ambang atas SD." };
  }
  if (body.label !== undefined) {
    const r = readRequiredString(body, "label", "Label klasifikasi", 2, 120);
    if (!r.ok) return r;
    out.label = r.data;
  }
  if (body.note !== undefined) {
    const r = readRequiredString(body, "note", "Catatan skrining", 5, 500);
    if (!r.ok) return r;
    out.note = r.data;
  }
  return { ok: true, data: out };
}
