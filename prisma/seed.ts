/**
 * Script seed database idempoten dengan data fiktif/sintetis untuk KILA Posyandu.
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 1 — 15 Model),
 *        docs/context/audit-etika-AI.md (UU PDP No. 27/2022 — data fiktif & WHO deterministik non-AI),
 *        src/data/mockKila.ts & src/lib/whoCalculator.ts.
 * Catatan: Jalankan lewat `npm run db:seed`. Aman dijalankan berulang kali (idempoten).
 */

import { createHash } from "node:crypto";
import {
  ChildGender,
  HowItWorksAudience,
  PrismaClient,
  ReferralStatus,
  ScheduleStatus,
  StockCategory,
  StockStatus,
  UserRole,
  WhoIndicator,
} from "@prisma/client";
import { hashPassword } from "better-auth/crypto";
import {
  computeWhoAssessment,
  maskChildName,
} from "../src/lib/whoCalculator";

// Memuat variabel lingkungan lokal dari .env (Node 24 built-in) bila belum ada di process.env
function loadLocalEnv(): void {
  if (!process.env.DATABASE_URL) {
    try {
      process.loadEnvFile(".env");
    } catch {
      // Abaikan bila variabel lingkungan sudah disuntikkan oleh host/CI
    }
  }
}

loadLocalEnv();

// Instance PrismaClient khusus eksekusi script seed
const prisma = new PrismaClient();

// Versi standar WHO & teks consent UU PDP yang dicatat pada data simulasi
const WHO_VERSION_LABEL = "Permenkes-2-2020/WHO-2006";
const CONSENT_TEXT_VERSION = "UU-PDP-2022-v1";

// Menghasilkan hash SHA-256 deterministik untuk nomor telepon wali (minimasi eksposur data)
function hashGuardianPhone(phone: string): string {
  // Normalisasi angka telepon sebelum di-hash
  const normalized = phone.replace(/\D/g, "");
  return createHash("sha256")
    .update(`kila-phone:${normalized}`)
    .digest("hex");
}

// Menentukan status stok otomatis berdasarkan jumlah dan ambang batas rendah
function resolveStockStatus(quantity: number, lowThreshold: number): StockStatus {
  if (quantity <= 0) return StockStatus.HABIS;
  if (quantity <= lowThreshold) return StockStatus.TERBATAS;
  return StockStatus.TERSEDIA;
}

// Membuat atau memperbarui akun pengguna beserta kredensial ter-hash Better Auth secara idempoten
async function upsertDemoAccount(params: {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  posyanduId: string | null;
  demoPassword: string;
}): Promise<void> {
  // Hash kata sandi memakai helper scrypt resmi Better Auth (tanpa plain text di database)
  const hashedPassword = await hashPassword(params.demoPassword);

  await prisma.user.upsert({
    where: { email: params.email },
    update: {
      name: params.name,
      role: params.role,
      posyanduId: params.posyanduId,
      emailVerified: true,
    },
    create: {
      id: params.id,
      name: params.name,
      email: params.email,
      role: params.role,
      posyanduId: params.posyanduId,
      emailVerified: true,
    },
  });

  // ID akun kredensial deterministik untuk provider email/password Better Auth
  const accountRowId = `acc-${params.id}`;

  await prisma.account.upsert({
    where: { id: accountRowId },
    update: {
      password: hashedPassword,
      accountId: params.id,
      providerId: "credential",
    },
    create: {
      id: accountRowId,
      userId: params.id,
      accountId: params.id,
      providerId: "credential",
      password: hashedPassword,
    },
  });
}

// Fungsi utama untuk mengisi seluruh domain data fiktif KILA secara idempoten
async function main(): Promise<void> {
  console.log("Memulai seed data fiktif KILA Posyandu...");

  // 1. Seed 4 unit Posyandu lintas kelurahan di Kota Cilegon
  const posyanduSeeds = [
    {
      code: "CLG-JMB-04",
      name: "Posyandu Melati RW 04",
      rw: "04",
      kelurahan: "Jombang",
      kecamatan: "Jombang",
      city: "Kota Cilegon",
      address: "Balai Warga RW 04, Kelurahan Jombang, Kota Cilegon",
      isActive: true,
    },
    {
      code: "CLG-CWD-02",
      name: "Posyandu Mawar RW 02",
      rw: "02",
      kelurahan: "Ciwaduk",
      kecamatan: "Cilegon",
      city: "Kota Cilegon",
      address: "Aula RT 03/RW 02, Kelurahan Ciwaduk, Kota Cilegon",
      isActive: true,
    },
    {
      code: "CLG-RMJ-07",
      name: "Posyandu Anggrek RW 07",
      rw: "07",
      kelurahan: "Ramanuju",
      kecamatan: "Purwakarta",
      city: "Kota Cilegon",
      address: "Poskeskel RW 07, Kelurahan Ramanuju, Kota Cilegon",
      isActive: true,
    },
    {
      code: "CLG-CTK-01",
      name: "Posyandu Dahlia RW 01",
      rw: "01",
      kelurahan: "Citangkil",
      kecamatan: "Citangkil",
      city: "Kota Cilegon",
      address: "Balai Pertemuan RW 01, Kelurahan Citangkil, Kota Cilegon",
      isActive: true,
    },
  ];

  // Peta kode Posyandu -> ID database hasil upsert
  const posyanduIdByCode = new Map<string, string>();
  for (const pos of posyanduSeeds) {
    const saved = await prisma.posyandu.upsert({
      where: { code: pos.code },
      update: {
        name: pos.name,
        rw: pos.rw,
        kelurahan: pos.kelurahan,
        kecamatan: pos.kecamatan,
        city: pos.city,
        address: pos.address,
        isActive: pos.isActive,
      },
      create: pos,
    });
    posyanduIdByCode.set(pos.code, saved.id);
  }

  // Referensi ID masing-masing Posyandu untuk relasi tabel lain
  const melatiId = posyanduIdByCode.get("CLG-JMB-04")!;
  const mawarId = posyanduIdByCode.get("CLG-CWD-02")!;
  const anggrekId = posyanduIdByCode.get("CLG-RMJ-07")!;
  const dahliaId = posyanduIdByCode.get("CLG-CTK-01")!;

  // 2. Seed akun demo RBAC (1 ADMIN Puskesmas & 2 KADER Posyandu) memakai hash Better Auth
  const demoAccounts = [
    {
      id: "seed-user-admin-01",
      name: "Admin Puskesmas Cilegon (Simulasi)",
      email: "admin@kila-demo.local",
      role: UserRole.ADMIN,
      posyanduId: null,
      demoPassword: "AdminKilaDemo2026!",
    },
    {
      id: "seed-user-kader-melati",
      name: "Ibu Sari Lestari (Kader Simulasi)",
      email: "kader.melati@kila-demo.local",
      role: UserRole.KADER,
      posyanduId: melatiId,
      demoPassword: "KaderMelati2026!",
    },
    {
      id: "seed-user-kader-mawar",
      name: "Ibu Ratna Wijaya (Kader Simulasi)",
      email: "kader.mawar@kila-demo.local",
      role: UserRole.KADER,
      posyanduId: mawarId,
      demoPassword: "KaderMawar2026!",
    },
  ];

  for (const acc of demoAccounts) {
    await upsertDemoAccount(acc);
  }

  // ID akun referensi untuk audit trail kolom updatedById/createdById/recordedById
  const adminUserId = "seed-user-admin-01";
  const kaderMelatiUserId = "seed-user-kader-melati";
  const kaderMawarUserId = "seed-user-kader-mawar";

  // 3. Seed katalog MasterStock (dikelola eksklusif oleh Admin Puskesmas)
  const masterStockSeeds = [
    {
      code: "VAC-POL",
      name: "Polio Tetes (bOPV)",
      category: StockCategory.VAKSIN,
      unit: "dosis",
      minAgeMonths: 1,
      description: "Imunisasi dasar polio oral untuk usia 1–4 bulan.",
    },
    {
      code: "VAC-BCG",
      name: "BCG",
      category: StockCategory.VAKSIN,
      unit: "dosis",
      minAgeMonths: 0,
      description: "Imunisasi pencegahan tuberkulosis untuk usia 0–1 bulan.",
    },
    {
      code: "VAC-MR",
      name: "Campak / MR",
      category: StockCategory.VAKSIN,
      unit: "dosis",
      minAgeMonths: 9,
      description: "Imunisasi Campak/Rubella usia 9 dan 18 bulan.",
    },
    {
      code: "VAC-DPT",
      name: "DPT-HB-Hib (Pentabio)",
      category: StockCategory.VAKSIN,
      unit: "dosis",
      minAgeMonths: 2,
      description: "Imunisasi dasar usia 2–4 bulan dan lanjutan 18 bulan.",
    },
    {
      code: "VAC-PCV",
      name: "PCV (Pneumokokus)",
      category: StockCategory.VAKSIN,
      unit: "dosis",
      minAgeMonths: 2,
      description: "Imunisasi Pneumokokus usia 2, 3, dan 12 bulan.",
    },
    {
      code: "VAC-RTV",
      name: "Rotavirus",
      category: StockCategory.VAKSIN,
      unit: "dosis",
      minAgeMonths: 2,
      description: "Imunisasi pencegahan diare berat usia 2–4 bulan.",
    },
    {
      code: "VIT-A-100",
      name: "Vitamin A Biru (100.000 IU)",
      category: StockCategory.VITAMIN,
      unit: "kapsul",
      minAgeMonths: 6,
      description: "Suplementasi Vitamin A untuk bayi usia 6–11 bulan.",
    },
    {
      code: "VIT-A-200",
      name: "Vitamin A Merah (200.000 IU)",
      category: StockCategory.VITAMIN,
      unit: "kapsul",
      minAgeMonths: 12,
      description: "Suplementasi Vitamin A untuk balita usia 12–59 bulan.",
    },
    {
      code: "NUT-PMT",
      name: "PMT Lokal Protein Hewani",
      category: StockCategory.OBAT,
      unit: "paket",
      minAgeMonths: 6,
      description: "Paket Makanan Tambahan lokal kaya protein hewani.",
    },
  ];

  // Peta kode MasterStock -> ID database hasil upsert
  const masterIdByCode = new Map<string, string>();
  for (const item of masterStockSeeds) {
    const saved = await prisma.masterStock.upsert({
      where: { code: item.code },
      update: {
        name: item.name,
        category: item.category,
        unit: item.unit,
        minAgeMonths: item.minAgeMonths,
        description: item.description,
        isActive: true,
      },
      create: item,
    });
    masterIdByCode.set(item.code, saved.id);
  }

  // 4. Seed PosyanduStock awal lintas 4 Posyandu
  const posyanduStockSeeds = [
    { posyanduId: melatiId, masterCode: "VAC-POL", quantity: 40, lowThreshold: 10, updatedById: kaderMelatiUserId },
    { posyanduId: melatiId, masterCode: "VAC-BCG", quantity: 8, lowThreshold: 10, updatedById: kaderMelatiUserId },
    { posyanduId: melatiId, masterCode: "VAC-MR", quantity: 25, lowThreshold: 10, updatedById: kaderMelatiUserId },
    { posyanduId: melatiId, masterCode: "VAC-DPT", quantity: 6, lowThreshold: 10, updatedById: kaderMelatiUserId },
    { posyanduId: melatiId, masterCode: "VIT-A-100", quantity: 35, lowThreshold: 10, updatedById: kaderMelatiUserId },
    { posyanduId: melatiId, masterCode: "VIT-A-200", quantity: 60, lowThreshold: 15, updatedById: kaderMelatiUserId },
    { posyanduId: mawarId, masterCode: "VAC-POL", quantity: 32, lowThreshold: 10, updatedById: kaderMawarUserId },
    { posyanduId: mawarId, masterCode: "VAC-MR", quantity: 18, lowThreshold: 10, updatedById: kaderMawarUserId },
    { posyanduId: mawarId, masterCode: "VIT-A-200", quantity: 44, lowThreshold: 15, updatedById: kaderMawarUserId },
    { posyanduId: anggrekId, masterCode: "VAC-DPT", quantity: 22, lowThreshold: 10, updatedById: adminUserId },
    { posyanduId: anggrekId, masterCode: "VAC-PCV", quantity: 15, lowThreshold: 10, updatedById: adminUserId },
    { posyanduId: anggrekId, masterCode: "VIT-A-100", quantity: 28, lowThreshold: 10, updatedById: adminUserId },
    { posyanduId: dahliaId, masterCode: "VAC-POL", quantity: 30, lowThreshold: 10, updatedById: adminUserId },
    { posyanduId: dahliaId, masterCode: "NUT-PMT", quantity: 12, lowThreshold: 10, updatedById: adminUserId },
  ];

  for (const stk of posyanduStockSeeds) {
    // ID MasterStock target untuk pasangan unik (posyanduId, masterStockId)
    const masterStockId = masterIdByCode.get(stk.masterCode)!;
    // Status stok terhitung otomatis
    const status = resolveStockStatus(stk.quantity, stk.lowThreshold);

    await prisma.posyanduStock.upsert({
      where: {
        posyanduId_masterStockId: {
          posyanduId: stk.posyanduId,
          masterStockId,
        },
      },
      update: {
        quantity: stk.quantity,
        lowThreshold: stk.lowThreshold,
        status,
        updatedById: stk.updatedById,
      },
      create: {
        posyanduId: stk.posyanduId,
        masterStockId,
        quantity: stk.quantity,
        lowThreshold: stk.lowThreshold,
        status,
        updatedById: stk.updatedById,
      },
    });
  }

  // 5. Seed Schedule kegiatan Posyandu
  const scheduleSeeds = [
    {
      id: "seed-sch-01",
      posyanduId: melatiId,
      title: "Posyandu Rutin & Penimbangan Desember",
      eventDate: new Date("2026-12-05T01:00:00.000Z"),
      startTime: "08:00",
      endTime: "11:00",
      location: "Balai Warga RW 04, Kel. Jombang",
      notes: "Antrean berdasarkan usia anak paling kecil. Wajib membawa Buku KIA.",
      status: ScheduleStatus.TERJADWAL,
      createdById: kaderMelatiUserId,
    },
    {
      id: "seed-sch-02",
      posyanduId: melatiId,
      title: "Kelas Ibu Balita & Demo MPASI Pangan Lokal",
      eventDate: new Date("2026-12-12T02:00:00.000Z"),
      startTime: "09:00",
      endTime: "11:00",
      location: "Balai Warga RW 04, Kel. Jombang",
      notes: "Terbuka untuk seluruh ibu hamil dan orang tua balita RW 04.",
      status: ScheduleStatus.TERJADWAL,
      createdById: kaderMelatiUserId,
    },
    {
      id: "seed-sch-03",
      posyanduId: melatiId,
      title: "Kunjungan Rumah & Validasi Balita Perlu Pantau",
      eventDate: new Date("2026-12-19T01:30:00.000Z"),
      startTime: "08:30",
      endTime: "10:30",
      location: "Wilayah RT 01–04 RW 04",
      notes: "Pendampingan khusus bersama Bidan Desa Puskesmas Jombang.",
      status: ScheduleStatus.TERJADWAL,
      createdById: kaderMelatiUserId,
    },
    {
      id: "seed-sch-04",
      posyanduId: mawarId,
      title: "Pelayanan Rutin Posyandu Mawar RW 02",
      eventDate: new Date("2026-12-08T01:00:00.000Z"),
      startTime: "08:00",
      endTime: "11:00",
      location: "Aula RT 03/RW 02, Kel. Ciwaduk",
      notes: "Layanan 100% gratis untuk warga RW 02.",
      status: ScheduleStatus.TERJADWAL,
      createdById: kaderMawarUserId,
    },
    {
      id: "seed-sch-05",
      posyanduId: anggrekId,
      title: "Posyandu Rutin Anggrek RW 07",
      eventDate: new Date("2026-12-10T01:00:00.000Z"),
      startTime: "08:00",
      endTime: "10:30",
      location: "Poskeskel RW 07, Kel. Ramanuju",
      notes: "Bawa Buku KIA & fotokopi KK untuk balita baru.",
      status: ScheduleStatus.TERJADWAL,
      createdById: adminUserId,
    },
    {
      id: "seed-sch-06",
      posyanduId: dahliaId,
      title: "Posyandu Rutin Dahlia RW 01",
      eventDate: new Date("2026-12-14T01:00:00.000Z"),
      startTime: "08:00",
      endTime: "11:00",
      location: "Balai Pertemuan RW 01, Kel. Citangkil",
      notes: "Prioritas bayi usia 0–11 bulan di sesi pertama.",
      status: ScheduleStatus.TERJADWAL,
      createdById: adminUserId,
    },
  ];

  for (const sch of scheduleSeeds) {
    await prisma.schedule.upsert({
      where: { id: sch.id },
      update: {
        title: sch.title,
        eventDate: sch.eventDate,
        startTime: sch.startTime,
        endTime: sch.endTime,
        location: sch.location,
        notes: sch.notes,
        status: sch.status,
      },
      create: sch,
    });
  }

  // 6. Seed artikel Literasi Kesehatan 1000 HPK
  const articleSeeds = [
    {
      slug: "pencegahan-stunting-pangan-lokal-cilegon",
      title: "Pencegahan Stunting Berbasis Pangan Lokal Kota Cilegon",
      category: "Pencegahan Stunting",
      excerpt:
        "Memanfaatkan ikan kembung, telur, tempe, dan sayuran segar pasar lokal untuk protein harian balita.",
      content:
        "Stunting terjadi akibat kekurangan gizi kronis dalam 1.000 Hari Pertama Kehidupan (HPK). Pencegahannya dapat memanfaatkan bahan pangan lokal seperti ikan kembung, telur ayam, dan hati ayam yang kaya protein hewani dan zat besi.\n\nTambahkan satu porsi protein hewani pada setiap jadwal makan utama balita sejak usia 6 bulan dan pantau TB/U secara rutin di Posyandu.",
      referenceSource: "Kemenkes RI — Buku KIA & Pedoman Gizi Seimbang",
      isPublished: true,
      authorId: adminUserId,
      publishedAt: new Date("2026-12-02T02:00:00.000Z"),
    },
    {
      slug: "panduan-mpasi-6-24-bulan-tekstur-porsi",
      title: "Panduan MPASI 6–24 Bulan: Tekstur, Porsi & Jadwal Makan",
      category: "Nutrisi 1000 HPK",
      excerpt:
        "Cara menaikkan tekstur makanan secara bertahap agar anak lahap dan berat badan naik sesuai pita hijau.",
      content:
        "Usia 6–8 bulan: berikan bubur kental/lumat 2–3 kali sehari secara bertahap.\n\nUsia 9–11 bulan: naikkan tekstur menjadi makanan cincang halus 3–4 kali sehari.\n\nUsia 12–24 bulan: makanan keluarga dipotong kecil dengan bumbu lembut sambil melanjutkan ASI hingga usia 2 tahun.",
      referenceSource: "WHO Complementary Feeding Guidelines & Kemenkes RI",
      isPublished: true,
      authorId: adminUserId,
      publishedAt: new Date("2026-11-25T02:00:00.000Z"),
    },
    {
      slug: "jadwal-imunisasi-dasar-lengkap-vitamin-a",
      title: "Jadwal Imunisasi Dasar Lengkap & Bulan Vitamin A",
      category: "Imunisasi Dasar",
      excerpt:
        "Ringkasan jadwal Polio, BCG, DPT-HB-Hib, Campak/MR, PCV, serta pemberian kapsul Vitamin A Biru & Merah.",
      content:
        "Imunisasi dasar lengkap di Posyandu melindungi anak dari penyakit menular berbahaya. Vitamin A diberikan gratis setiap Februari dan Agustus: kapsul Biru (100.000 IU) untuk bayi 6–11 bulan, dan kapsul Merah (200.000 IU) untuk balita 12–59 bulan.",
      referenceSource: "Permenkes RI tentang Penyelenggaraan Imunisasi",
      isPublished: true,
      authorId: adminUserId,
      publishedAt: new Date("2026-11-18T02:00:00.000Z"),
    },
    {
      slug: "digitalisasi-sekali-catat-kader-jombang",
      title: "Digitalisasi Sekali Catat Kader Posyandu di Kelurahan Jombang",
      category: "Berita Posyandu",
      excerpt:
        "Mengurangi beban salin ulang buku register bulanan sehingga kader punya lebih banyak waktu konseling ibu.",
      content:
        "Melalui alur Sekali Catat, kader cukup mencatat hasil penimbangan satu kali sehingga grafik KMS Digital dan rekap bulanan Puskesmas terbentuk otomatis tanpa salin ulang.",
      referenceSource: "Tim Pengembang KILA — Data Simulasi Program",
      isPublished: true,
      authorId: adminUserId,
      publishedAt: new Date("2026-11-10T02:00:00.000Z"),
    },
  ];

  for (const art of articleSeeds) {
    await prisma.article.upsert({
      where: { slug: art.slug },
      update: {
        title: art.title,
        category: art.category,
        excerpt: art.excerpt,
        content: art.content,
        referenceSource: art.referenceSource,
        isPublished: art.isPublished,
        publishedAt: art.publishedAt,
      },
      create: art,
    });
  }

  // 7. Seed HowItWorksStep untuk halaman Cara Kerja
  const howItWorksSeeds = [
    {
      id: "seed-hiw-01",
      stepOrder: 1,
      title: "Cek KMS Digital Tanpa Buat Akun",
      description:
        "Masukkan Nomor Telepon/WhatsApp terdaftar, verifikasi 6 digit Kode OTP, dan lihat kurva WHO anak secara langsung dengan identitas disamarkan.",
      audience: HowItWorksAudience.PUBLIK,
      isActive: true,
    },
    {
      id: "seed-hiw-02",
      stepOrder: 2,
      title: "Sekali Catat & Mode Draf Offline",
      description:
        "Input BB, TB, LiLA, Lingkar Kepala, serta centang imunisasi dalam satu layar. Sistem menghitung Z-score WHO secara deterministik dan tetap berjalan saat sinyal minim.",
      audience: HowItWorksAudience.KADER,
      isActive: true,
    },
    {
      id: "seed-hiw-03",
      stepOrder: 3,
      title: "Rekap Otomatis & Tindak Lanjut Rujukan",
      description:
        "Data kunjungan otomatis membentuk register bulanan anonim, menandai balita berisiko (< -2 SD), dan dapat diekspor ke CSV untuk pelaporan Puskesmas.",
      audience: HowItWorksAudience.PUSKESMAS,
      isActive: true,
    },
  ];

  for (const step of howItWorksSeeds) {
    await prisma.howItWorksStep.upsert({
      where: { id: step.id },
      update: {
        stepOrder: step.stepOrder,
        title: step.title,
        description: step.description,
        audience: step.audience,
        isActive: step.isActive,
      },
      create: step,
    });
  }

  // 8. Seed WhoStandard mengacu pada Permenkes RI No. 2 Tahun 2020 (skrining deterministik non-AI)
  const whoStandardSeeds = [
    {
      indicator: WhoIndicator.BBU,
      version: WHO_VERSION_LABEL,
      lowThresholdSd: -2.0,
      highThresholdSd: 1.0,
      label: "Berat badan normal",
      note: "Indikasi skrining awal BB/U normal (-2 SD s.d. +1 SD). Bukan diagnosis klinis final.",
      updatedById: adminUserId,
    },
    {
      indicator: WhoIndicator.BBU,
      version: WHO_VERSION_LABEL,
      lowThresholdSd: -3.0,
      highThresholdSd: -2.0,
      label: "Berat badan kurang",
      note: "Indikasi skrining awal BB/U di bawah -2 SD. Perlu pemantauan & konfirmasi bidan/nakes.",
      updatedById: adminUserId,
    },
    {
      indicator: WhoIndicator.TBU,
      version: WHO_VERSION_LABEL,
      lowThresholdSd: -2.0,
      highThresholdSd: 3.0,
      label: "Normal",
      note: "Indikasi skrining awal TB/U normal (-2 SD s.d. +3 SD). Bukan diagnosis klinis final.",
      updatedById: adminUserId,
    },
    {
      indicator: WhoIndicator.TBU,
      version: WHO_VERSION_LABEL,
      lowThresholdSd: -3.0,
      highThresholdSd: -2.0,
      label: "Risiko pendek",
      note: "Indikasi skrining awal TB/U < -2 SD mengacu Permenkes No. 2/2020. Wajib dikonfirmasi tenaga kesehatan.",
      updatedById: adminUserId,
    },
    {
      indicator: WhoIndicator.BBTB,
      version: WHO_VERSION_LABEL,
      lowThresholdSd: -2.0,
      highThresholdSd: 1.0,
      label: "Gizi baik",
      note: "Indikasi skrining awal BB/TB gizi baik (-2 SD s.d. +1 SD). Bukan diagnosis klinis final.",
      updatedById: adminUserId,
    },
    {
      indicator: WhoIndicator.BBTB,
      version: WHO_VERSION_LABEL,
      lowThresholdSd: -3.0,
      highThresholdSd: -2.0,
      label: "Gizi kurang",
      note: "Indikasi skrining awal BB/TB < -2 SD. Perlu evaluasi gizi lanjutan oleh Puskesmas.",
      updatedById: adminUserId,
    },
  ];

  for (const std of whoStandardSeeds) {
    await prisma.whoStandard.upsert({
      where: {
        indicator_version_label: {
          indicator: std.indicator,
          version: std.version,
          label: std.label,
        },
      },
      update: {
        lowThresholdSd: std.lowThresholdSd,
        highThresholdSd: std.highThresholdSd,
        note: std.note,
        updatedById: std.updatedById,
      },
      create: std,
    });
  }

  // 9. Seed data balita fiktif (Child + consent UU PDP) beserta kunjungan (Visit)
  const childrenSeeds = [
    {
      kmsCode: "KMS-04-001",
      posyanduId: melatiId,
      recordedById: kaderMelatiUserId,
      fullName: "Raka Alfarizi",
      gender: ChildGender.L,
      birthDate: new Date("2024-11-07T00:00:00.000Z"),
      guardianName: "Ibu Rina Kartika",
      guardianPhone: "081234567890",
      allergies: "Tidak ada riwayat alergi obat/makanan.",
      visits: [
        {
          clientMutationId: "seed-v-001-1",
          visitDate: new Date("2026-05-07T02:00:00.000Z"),
          ageMonths: 18,
          weightKg: 11.0,
          heightCm: 83.0,
          headCircCm: 47.2,
          muacCm: 14.5,
          givenItems: ["Campak / MR"],
        },
        {
          clientMutationId: "seed-v-001-2",
          visitDate: new Date("2026-09-07T02:00:00.000Z"),
          ageMonths: 22,
          weightKg: 11.6,
          heightCm: 85.4,
          headCircCm: 47.8,
          muacCm: 14.8,
          givenItems: ["Vitamin A Merah (200.000 IU)"],
        },
        {
          clientMutationId: "seed-v-001-3",
          visitDate: new Date("2026-11-07T02:00:00.000Z"),
          ageMonths: 24,
          weightKg: 12.2,
          heightCm: 87.0,
          headCircCm: 48.2,
          muacCm: 15.0,
          givenItems: ["DPT-HB-Hib (Pentabio)"],
        },
      ],
    },
    {
      kmsCode: "KMS-04-002",
      posyanduId: melatiId,
      recordedById: kaderMelatiUserId,
      fullName: "Mila Febriani",
      gender: ChildGender.P,
      birthDate: new Date("2024-11-12T00:00:00.000Z"),
      guardianName: "Ibu Dewi Anggraini",
      guardianPhone: "081298765432",
      allergies: "Alergi susu sapi (anjuran protein ikan kembung & telur).",
      visits: [
        {
          clientMutationId: "seed-v-002-1",
          visitDate: new Date("2026-09-07T02:00:00.000Z"),
          ageMonths: 22,
          weightKg: 9.1,
          heightCm: 76.9,
          headCircCm: 45.4,
          muacCm: 12.9,
          givenItems: ["Vitamin A Merah (200.000 IU)"],
        },
        {
          clientMutationId: "seed-v-002-2",
          visitDate: new Date("2026-11-07T02:00:00.000Z"),
          ageMonths: 24,
          weightKg: 9.4,
          heightCm: 78.0,
          headCircCm: 45.8,
          muacCm: 13.1,
          givenItems: [],
        },
      ],
    },
    {
      kmsCode: "KMS-04-003",
      posyanduId: melatiId,
      recordedById: kaderMelatiUserId,
      fullName: "Dimas Pratama",
      gender: ChildGender.L,
      birthDate: new Date("2025-11-05T00:00:00.000Z"),
      guardianName: "Ibu Rina Kartika",
      guardianPhone: "081234567890",
      allergies: null,
      visits: [
        {
          clientMutationId: "seed-v-003-1",
          visitDate: new Date("2026-11-07T02:00:00.000Z"),
          ageMonths: 12,
          weightKg: 9.6,
          heightCm: 75.5,
          headCircCm: 46.2,
          muacCm: 14.3,
          givenItems: ["Polio Tetes (bOPV)", "Vitamin A Biru (100.000 IU)"],
        },
      ],
    },
    {
      kmsCode: "KMS-04-004",
      posyanduId: melatiId,
      recordedById: kaderMelatiUserId,
      fullName: "Kayla Nabila",
      gender: ChildGender.P,
      birthDate: new Date("2025-03-10T00:00:00.000Z"),
      guardianName: "Ibu Lestari Putri",
      guardianPhone: "085611122233",
      allergies: null,
      visits: [
        {
          clientMutationId: "seed-v-004-1",
          visitDate: new Date("2026-11-07T02:00:00.000Z"),
          ageMonths: 20,
          weightKg: 8.9,
          heightCm: 80.0,
          headCircCm: 46.0,
          muacCm: 13.4,
          givenItems: [],
        },
      ],
    },
    {
      kmsCode: "KMS-02-005",
      posyanduId: mawarId,
      recordedById: kaderMawarUserId,
      fullName: "Salsa Larasati",
      gender: ChildGender.P,
      birthDate: new Date("2025-05-11T00:00:00.000Z"),
      guardianName: "Ibu Maya Sari",
      guardianPhone: "085722233344",
      allergies: null,
      visits: [
        {
          clientMutationId: "seed-v-005-1",
          visitDate: new Date("2026-11-07T02:00:00.000Z"),
          ageMonths: 18,
          weightKg: 8.3,
          heightCm: 73.8,
          headCircCm: 45.1,
          muacCm: 12.9,
          givenItems: ["Campak / MR"],
        },
      ],
    },
    {
      kmsCode: "KMS-07-006",
      posyanduId: anggrekId,
      recordedById: adminUserId,
      fullName: "Naufal Taufik",
      gender: ChildGender.L,
      birthDate: new Date("2026-02-04T00:00:00.000Z"),
      guardianName: "Ibu Fitriani",
      guardianPhone: "081944455566",
      allergies: null,
      visits: [
        {
          clientMutationId: "seed-v-006-1",
          visitDate: new Date("2026-11-07T02:00:00.000Z"),
          ageMonths: 9,
          weightKg: 8.9,
          heightCm: 72.1,
          headCircCm: 44.8,
          muacCm: 14.1,
          givenItems: ["PCV (Pneumokokus)"],
        },
      ],
    },
  ];

  // Peta kode KMS -> ID child dan ID visit terakhir untuk pembuatan rujukan simulasi
  const childIdByKms = new Map<string, string>();
  const latestVisitIdByKms = new Map<string, string>();

  for (const c of childrenSeeds) {
    // Penyamaran nama balita dan hash nomor telepon sesuai prinsip UU PDP
    const maskedName = maskChildName(c.fullName);
    const phoneHash = hashGuardianPhone(c.guardianPhone);
    const phoneLast4 = c.guardianPhone.slice(-4);

    const savedChild = await prisma.child.upsert({
      where: { kmsCode: c.kmsCode },
      update: {
        fullName: c.fullName,
        maskedName,
        gender: c.gender,
        birthDate: c.birthDate,
        guardianName: c.guardianName,
        guardianPhoneHash: phoneHash,
        guardianPhoneLast4: phoneLast4,
        allergies: c.allergies,
        posyanduId: c.posyanduId,
        consentGiven: true,
        consentTextVersion: CONSENT_TEXT_VERSION,
      },
      create: {
        kmsCode: c.kmsCode,
        fullName: c.fullName,
        maskedName,
        gender: c.gender,
        birthDate: c.birthDate,
        guardianName: c.guardianName,
        guardianPhoneHash: phoneHash,
        guardianPhoneLast4: phoneLast4,
        allergies: c.allergies,
        posyanduId: c.posyanduId,
        consentGiven: true,
        consentAt: new Date("2026-05-01T02:00:00.000Z"),
        consentTextVersion: CONSENT_TEXT_VERSION,
      },
    });
    childIdByKms.set(c.kmsCode, savedChild.id);

    // Label gender untuk parameter fungsi kalkulator WHO deterministik
    const whoGender = c.gender === ChildGender.L ? "Laki-laki" : "Perempuan";

    for (const v of c.visits) {
      // Hitung Z-score & label skrining WHO secara deterministik di server (bukan AI)
      const who = computeWhoAssessment({
        ageMonths: v.ageMonths,
        gender: whoGender,
        bb: v.weightKg,
        tb: v.heightCm,
      });

      const savedVisit = await prisma.visit.upsert({
        where: { clientMutationId: v.clientMutationId },
        update: {
          visitDate: v.visitDate,
          ageMonths: v.ageMonths,
          weightKg: v.weightKg,
          heightCm: v.heightCm,
          headCircCm: v.headCircCm,
          muacCm: v.muacCm,
          zBbu: who.zBBU,
          zTbu: who.zTBU,
          zBbtb: who.zBBTB,
          statusBbu: who.labelBBU,
          statusTbu: who.labelTBU,
          statusBbtb: who.labelBBTB,
          whoVersion: WHO_VERSION_LABEL,
          givenItems: v.givenItems,
        },
        create: {
          clientMutationId: v.clientMutationId,
          childId: savedChild.id,
          posyanduId: c.posyanduId,
          recordedById: c.recordedById,
          visitDate: v.visitDate,
          ageMonths: v.ageMonths,
          weightKg: v.weightKg,
          heightCm: v.heightCm,
          headCircCm: v.headCircCm,
          muacCm: v.muacCm,
          zBbu: who.zBBU,
          zTbu: who.zTBU,
          zBbtb: who.zBBTB,
          statusBbu: who.labelBBU,
          statusTbu: who.labelTBU,
          statusBbtb: who.labelBBTB,
          whoVersion: WHO_VERSION_LABEL,
          givenItems: v.givenItems,
        },
      });
      latestVisitIdByKms.set(c.kmsCode, savedVisit.id);
    }
  }

  // 10. Seed rujukan (Referral) untuk balita dengan indikasi skrining TB/U < -2 SD
  const referralSeeds = [
    {
      id: "seed-ref-01",
      childId: childIdByKms.get("KMS-02-005")!,
      visitId: latestVisitIdByKms.get("KMS-02-005") ?? null,
      posyanduId: mawarId,
      markedById: adminUserId,
      reason: "Indikasi skrining awal TB/U < -2 SD — perlu konfirmasi gizi Puskesmas",
      targetFacility: "Puskesmas Cilegon",
      status: ReferralStatus.FOLLOWED_UP,
      notes: "Dijadwalkan evaluasi bersama tenaga gizi dan pemberian PMT lokal.",
    },
    {
      id: "seed-ref-02",
      childId: childIdByKms.get("KMS-04-002")!,
      visitId: latestVisitIdByKms.get("KMS-04-002") ?? null,
      posyanduId: melatiId,
      markedById: adminUserId,
      reason: "Indikasi skrining awal TB/U < -2 SD & riwayat alergi susu sapi",
      targetFacility: "Puskesmas Jombang",
      status: ReferralStatus.OPEN,
      notes: "Rekomendasi konseling alternatif protein hewani lokal (ikan kembung & telur).",
    },
  ];

  for (const ref of referralSeeds) {
    await prisma.referral.upsert({
      where: { id: ref.id },
      update: {
        visitId: ref.visitId,
        reason: ref.reason,
        targetFacility: ref.targetFacility,
        status: ref.status,
        notes: ref.notes,
      },
      create: ref,
    });
  }

  console.log("Seed data fiktif KILA selesai dengan sukses.");
  console.log("--- Akun Demo Lokal (Hanya Output Terminal, Tidak di Kode Frontend) ---");
  for (const acc of demoAccounts) {
    console.log(`  [${acc.role}] ${acc.email} / ${acc.demoPassword}`);
  }
}

main()
  .catch((err) => {
    console.error("Gagal menjalankan seed database KILA:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
