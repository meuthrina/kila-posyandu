import type {
  ChildGender,
  NutritionalOverallStatus,
  WhoStandardsConfig,
} from "@/lib/whoCalculator";

// ============================================================================
// TIPE DATA DOMAIN KILA (POSYANDU KOTA CILEGON)
// ============================================================================

export interface PosyanduItem {
  id: string;
  name: string;
  kelurahan: string;
  address: string;
  leadKader: string;
  activeChildrenCount: number;
  status: "Aktif" | "Nonaktif";
}

export type StockCategory = "Vaksin" | "Suplemen" | "Gizi";

export interface MasterStockItem {
  id: string;
  code: string;
  name: string;
  unit: string;
  targetAge: string;
  category: StockCategory;
}

export interface PosyanduStockItem {
  id: string;
  posyanduId: string;
  masterId: string;
  count: number;
  updatedAt: string;
}

export interface PosyanduScheduleItem {
  id: string;
  posyanduId: string;
  dateISO: string;
  title: string;
  timeRange: string;
  location: string;
  focusService: string;
  note: string;
  status: "Terjadwal" | "Rencana" | "Selesai";
}

export interface ChildVisitRecord {
  id: string;
  date: string;
  shortDate: string;
  ageMonths: number;
  bb: number;
  tb: number;
  lila: number;
  lk: number;
  given: string[];
  status: NutritionalOverallStatus;
}

export interface ChildRecord {
  id: string;
  posyanduId: string;
  maskedName: string;
  parentName: string;
  gender: ChildGender;
  ageMonths: number;
  dob: string;
  phone: string;
  addressRtRw: string;
  nextControl: string;
  allergies: string;
  referred: boolean;
  visits: ChildVisitRecord[];
}

export interface LiteracyArticle {
  id: string;
  category: string;
  readTime: string;
  date: string;
  published: boolean;
  title: string;
  summary: string;
  content: string[];
}

export interface HowItWorksStep {
  id: string;
  roleTag: string;
  stepNumber: string;
  title: string;
  description: string;
}

export interface StuntingTrendItem {
  month: string;
  percentage: number;
  barWidth: string;
}

export interface PartnershipSchemeItem {
  id: string;
  title: string;
  description: string;
}

export interface SocialImpactMetrics {
  regionLabel: string;
  immunizationCoveragePct: number;
  immunizationCoverageDetail: string;
  serviceReachPct: number;
  serviceReachDetail: string;
  baseInterventionCount: number;
  totalRiskTargetCount: number;
  stuntingTrendTitle: string;
  stuntingTrendSubtitle: string;
  stuntingTrends: StuntingTrendItem[];
  simulationDisclaimer: string;
  privacyNotice: string;
  partnershipSchemes: PartnershipSchemeItem[];
}

export interface DemoParentPhoneItem {
  phone: string;
  label: string;
}

// ============================================================================
// MOCK DATA AWAL KILA (TERHUBUNG ANTARA PUBLIK, KADER, & CMS ADMINISTRATOR)
// ============================================================================

export const INITIAL_POSYANDU_LIST: PosyanduItem[] = [
  {
    id: "pos-melati-04",
    name: "Posyandu Melati RW 04",
    kelurahan: "Kel. Jombang, Kota Cilegon",
    address: "Balai Warga RW 04, Kelurahan Jombang, Kota Cilegon",
    leadKader: "Ibu Sari Lestari",
    activeChildrenCount: 48,
    status: "Aktif",
  },
  {
    id: "pos-mawar-02",
    name: "Posyandu Mawar RW 02",
    kelurahan: "Kel. Ciwaduk, Kota Cilegon",
    address: "Aula RT 03/RW 02, Kelurahan Ciwaduk, Kota Cilegon",
    leadKader: "Ibu Ratna Wijaya",
    activeChildrenCount: 52,
    status: "Aktif",
  },
  {
    id: "pos-anggrek-07",
    name: "Posyandu Anggrek RW 07",
    kelurahan: "Kel. Ramanuju, Kota Cilegon",
    address: "Poskeskel RW 07, Kelurahan Ramanuju, Kota Cilegon",
    leadKader: "Ibu Nurul Hidayah",
    activeChildrenCount: 45,
    status: "Aktif",
  },
  {
    id: "pos-dahlia-01",
    name: "Posyandu Dahlia RW 01",
    kelurahan: "Kel. Citangkil, Kota Cilegon",
    address: "Balai Pertemuan RW 01, Kelurahan Citangkil, Kota Cilegon",
    leadKader: "Ibu Fitri Handayani",
    activeChildrenCount: 41,
    status: "Aktif",
  },
];

export const INITIAL_MASTER_STOCK_CATALOG: MasterStockItem[] = [
  {
    id: "mst-polio",
    code: "VAC-POL",
    name: "Polio Tetes (bOPV)",
    unit: "dosis",
    targetAge: "1–4 Bulan",
    category: "Vaksin",
  },
  {
    id: "mst-bcg",
    code: "VAC-BCG",
    name: "BCG",
    unit: "dosis",
    targetAge: "0–1 Bulan",
    category: "Vaksin",
  },
  {
    id: "mst-campak",
    code: "VAC-MR",
    name: "Campak / MR",
    unit: "dosis",
    targetAge: "9 & 18 Bulan",
    category: "Vaksin",
  },
  {
    id: "mst-dpt",
    code: "VAC-DPT",
    name: "DPT-HB-Hib (Pentabio)",
    unit: "dosis",
    targetAge: "2–4 & 18 Bulan",
    category: "Vaksin",
  },
  {
    id: "mst-pcv",
    code: "VAC-PCV",
    name: "PCV (Pneumokokus)",
    unit: "dosis",
    targetAge: "2, 3 & 12 Bulan",
    category: "Vaksin",
  },
  {
    id: "mst-rota",
    code: "VAC-RTV",
    name: "Rotavirus",
    unit: "dosis",
    targetAge: "2–4 Bulan",
    category: "Vaksin",
  },
  {
    id: "mst-vit-biru",
    code: "VIT-A-100",
    name: "Vitamin A Biru (100.000 IU)",
    unit: "kapsul",
    targetAge: "6–11 Bulan",
    category: "Suplemen",
  },
  {
    id: "mst-vit-merah",
    code: "VIT-A-200",
    name: "Vitamin A Merah (200.000 IU)",
    unit: "kapsul",
    targetAge: "12–59 Bulan",
    category: "Suplemen",
  },
  {
    id: "mst-pmt",
    code: "NUT-PMT",
    name: "PMT Lokal Protein Hewani",
    unit: "paket",
    targetAge: "Balita Kurang Gizi",
    category: "Gizi",
  },
];

export const INITIAL_POSYANDU_STOCKS: PosyanduStockItem[] = [
  { id: "stk-1", posyanduId: "pos-melati-04", masterId: "mst-polio", count: 40, updatedAt: "07.30 WIB" },
  { id: "stk-2", posyanduId: "pos-melati-04", masterId: "mst-bcg", count: 8, updatedAt: "07.30 WIB" },
  { id: "stk-3", posyanduId: "pos-melati-04", masterId: "mst-campak", count: 25, updatedAt: "07.30 WIB" },
  { id: "stk-4", posyanduId: "pos-melati-04", masterId: "mst-dpt", count: 6, updatedAt: "07.30 WIB" },
  { id: "stk-5", posyanduId: "pos-melati-04", masterId: "mst-vit-biru", count: 35, updatedAt: "07.30 WIB" },
  { id: "stk-6", posyanduId: "pos-melati-04", masterId: "mst-vit-merah", count: 60, updatedAt: "07.30 WIB" },

  { id: "stk-7", posyanduId: "pos-mawar-02", masterId: "mst-polio", count: 32, updatedAt: "08.00 WIB" },
  { id: "stk-8", posyanduId: "pos-mawar-02", masterId: "mst-campak", count: 18, updatedAt: "08.00 WIB" },
  { id: "stk-9", posyanduId: "pos-mawar-02", masterId: "mst-vit-merah", count: 44, updatedAt: "08.00 WIB" },

  { id: "stk-10", posyanduId: "pos-anggrek-07", masterId: "mst-dpt", count: 22, updatedAt: "08.15 WIB" },
  { id: "stk-11", posyanduId: "pos-anggrek-07", masterId: "mst-pcv", count: 15, updatedAt: "08.15 WIB" },
  { id: "stk-12", posyanduId: "pos-anggrek-07", masterId: "mst-vit-biru", count: 28, updatedAt: "08.15 WIB" },

  { id: "stk-13", posyanduId: "pos-dahlia-01", masterId: "mst-polio", count: 30, updatedAt: "07.45 WIB" },
  { id: "stk-14", posyanduId: "pos-dahlia-01", masterId: "mst-pmt", count: 12, updatedAt: "07.45 WIB" },
];

export const INITIAL_SCHEDULES: PosyanduScheduleItem[] = [
  {
    id: "sch-1",
    posyanduId: "pos-melati-04",
    dateISO: "2026-12-05",
    title: "Posyandu Rutin & Penimbangan Desember",
    timeRange: "08.00–11.00 WIB",
    location: "Balai Warga RW 04, Kel. Jombang",
    focusService: "Penimbangan BB/TB, Imunisasi DPT & Polio",
    note: "Antrean berdasarkan usia anak paling kecil. Wajib membawa Buku KIA.",
    status: "Terjadwal",
  },
  {
    id: "sch-2",
    posyanduId: "pos-melati-04",
    dateISO: "2026-12-12",
    title: "Kelas Ibu Balita & Demo MPASI Pangan Lokal",
    timeRange: "09.00–11.00 WIB",
    location: "Balai Warga RW 04, Kel. Jombang",
    focusService: "Edukasi Protein Hewani Lokal & Konseling Bidan",
    note: "Terbuka untuk seluruh ibu hamil dan orang tua balita RW 04.",
    status: "Terjadwal",
  },
  {
    id: "sch-3",
    posyanduId: "pos-melati-04",
    dateISO: "2026-12-19",
    title: "Kunjungan Rumah & Validasi Balita Perlu Pantau",
    timeRange: "08.30–10.30 WIB",
    location: "Wilayah RT 01–04 RW 04",
    focusService: "Pendampingan Tumbuh Kembang & PMT Lokal",
    note: "Pendampingan khusus bersama Bidan Desa Puskesmas Jombang.",
    status: "Rencana",
  },
  {
    id: "sch-4",
    posyanduId: "pos-mawar-02",
    dateISO: "2026-12-08",
    title: "Pelayanan Rutin Posyandu Mawar RW 02",
    timeRange: "08.00–11.00 WIB",
    location: "Aula RT 03/RW 02, Kel. Ciwaduk",
    focusService: "Antropometri Lengkap & Campak/MR",
    note: "Layanan 100% gratis untuk warga RW 02.",
    status: "Terjadwal",
  },
  {
    id: "sch-5",
    posyanduId: "pos-anggrek-07",
    dateISO: "2026-12-10",
    title: "Posyandu Rutin Anggrek RW 07",
    timeRange: "08.00–10.30 WIB",
    location: "Poskeskel RW 07, Kel. Ramanuju",
    focusService: "Penimbangan & Imunisasi PCV",
    note: "Bawa Buku KIA & fotokopi KK untuk balita baru.",
    status: "Terjadwal",
  },
  {
    id: "sch-6",
    posyanduId: "pos-dahlia-01",
    dateISO: "2026-12-14",
    title: "Posyandu Rutin Dahlia RW 01",
    timeRange: "08.00–11.00 WIB",
    location: "Balai Pertemuan RW 01, Kel. Citangkil",
    focusService: "Penimbangan & Distribusi PMT Lokal",
    note: "Prioritas bayi usia 0–11 bulan di sesi pertama.",
    status: "Terjadwal",
  },
];

export const INITIAL_CHILDREN: ChildRecord[] = [
  {
    id: "KMS-04-001",
    posyanduId: "pos-melati-04",
    maskedName: "Ananda R*** A***",
    parentName: "Ibu Rina Kartika",
    gender: "Laki-laki",
    ageMonths: 24,
    dob: "7 November 2024",
    phone: "081234567890",
    addressRtRw: "RT 02 / RW 04",
    nextControl: "5 Desember 2026",
    allergies: "Tidak ada riwayat alergi obat/makanan.",
    referred: false,
    visits: [
      {
        id: "v-001-4",
        date: "7 November 2026",
        shortDate: "07 Nov 2026",
        ageMonths: 24,
        bb: 12.2,
        tb: 87.0,
        lila: 15.0,
        lk: 48.2,
        given: ["DPT-HB-Hib (Pentabio)"],
        status: "Normal",
      },
      {
        id: "v-001-3",
        date: "7 Oktober 2026",
        shortDate: "07 Okt 2026",
        ageMonths: 23,
        bb: 11.9,
        tb: 86.2,
        lila: 14.9,
        lk: 48.0,
        given: [],
        status: "Normal",
      },
      {
        id: "v-001-2",
        date: "7 September 2026",
        shortDate: "07 Sep 2026",
        ageMonths: 22,
        bb: 11.6,
        tb: 85.4,
        lila: 14.8,
        lk: 47.8,
        given: ["Vitamin A Merah (200.000 IU)"],
        status: "Normal",
      },
      {
        id: "v-001-1",
        date: "7 Mei 2026",
        shortDate: "07 Mei 2026",
        ageMonths: 18,
        bb: 11.0,
        tb: 83.0,
        lila: 14.5,
        lk: 47.2,
        given: ["Campak / MR"],
        status: "Normal",
      },
    ],
  },
  {
    id: "KMS-04-002",
    posyanduId: "pos-melati-04",
    maskedName: "Ananda M*** F***",
    parentName: "Ibu Dewi Anggraini",
    gender: "Perempuan",
    ageMonths: 24,
    dob: "12 November 2024",
    phone: "081298765432",
    addressRtRw: "RT 01 / RW 04",
    nextControl: "5 Desember 2026",
    allergies: "Alergi susu sapi (anjuran protein ikan kembung & telur).",
    referred: false,
    visits: [
      {
        id: "v-002-3",
        date: "7 November 2026",
        shortDate: "07 Nov 2026",
        ageMonths: 24,
        bb: 9.4,
        tb: 78.0,
        lila: 13.1,
        lk: 45.8,
        given: [],
        status: "Risiko pendek",
      },
      {
        id: "v-002-2",
        date: "7 Oktober 2026",
        shortDate: "07 Okt 2026",
        ageMonths: 23,
        bb: 9.2,
        tb: 77.4,
        lila: 13.0,
        lk: 45.6,
        given: [],
        status: "Risiko pendek",
      },
      {
        id: "v-002-1",
        date: "7 September 2026",
        shortDate: "07 Sep 2026",
        ageMonths: 22,
        bb: 9.1,
        tb: 76.9,
        lila: 12.9,
        lk: 45.4,
        given: ["Vitamin A Merah (200.000 IU)"],
        status: "Risiko pendek",
      },
    ],
  },
  {
    id: "KMS-04-003",
    posyanduId: "pos-melati-04",
    maskedName: "Ananda D*** P***",
    parentName: "Ibu Rina Kartika",
    gender: "Laki-laki",
    ageMonths: 12,
    dob: "5 November 2025",
    phone: "081234567890",
    addressRtRw: "RT 02 / RW 04",
    nextControl: "5 Desember 2026",
    allergies: "Tidak ada riwayat alergi.",
    referred: false,
    visits: [
      {
        id: "v-003-2",
        date: "7 November 2026",
        shortDate: "07 Nov 2026",
        ageMonths: 12,
        bb: 9.6,
        tb: 75.5,
        lila: 14.3,
        lk: 46.2,
        given: ["Polio Tetes (bOPV)", "Vitamin A Biru (100.000 IU)"],
        status: "Normal",
      },
      {
        id: "v-003-1",
        date: "7 Oktober 2026",
        shortDate: "07 Okt 2026",
        ageMonths: 11,
        bb: 9.3,
        tb: 74.4,
        lila: 14.1,
        lk: 45.9,
        given: [],
        status: "Normal",
      },
    ],
  },
  {
    id: "KMS-04-004",
    posyanduId: "pos-melati-04",
    maskedName: "Ananda K*** N***",
    parentName: "Ibu Lestari Putri",
    gender: "Perempuan",
    ageMonths: 20,
    dob: "10 Maret 2025",
    phone: "085611122233",
    addressRtRw: "RT 03 / RW 04",
    nextControl: "5 Desember 2026",
    allergies: "Tidak ada riwayat alergi.",
    referred: false,
    visits: [
      {
        id: "v-004-2",
        date: "7 November 2026",
        shortDate: "07 Nov 2026",
        ageMonths: 20,
        bb: 8.9,
        tb: 80.0,
        lila: 13.4,
        lk: 46.0,
        given: [],
        status: "Perlu pantau",
      },
      {
        id: "v-004-1",
        date: "7 Oktober 2026",
        shortDate: "07 Okt 2026",
        ageMonths: 19,
        bb: 8.8,
        tb: 79.3,
        lila: 13.3,
        lk: 45.8,
        given: [],
        status: "Perlu pantau",
      },
    ],
  },
  {
    id: "KMS-02-005",
    posyanduId: "pos-mawar-02",
    maskedName: "Ananda S*** L***",
    parentName: "Ibu Maya Sari",
    gender: "Perempuan",
    ageMonths: 18,
    dob: "11 Mei 2025",
    phone: "085722233344",
    addressRtRw: "RT 03 / RW 02",
    nextControl: "8 Desember 2026",
    allergies: "Tidak ada riwayat alergi.",
    referred: true,
    visits: [
      {
        id: "v-005-1",
        date: "7 November 2026",
        shortDate: "07 Nov 2026",
        ageMonths: 18,
        bb: 8.3,
        tb: 73.8,
        lila: 12.9,
        lk: 45.1,
        given: ["Campak / MR"],
        status: "Risiko pendek",
      },
    ],
  },
  {
    id: "KMS-07-006",
    posyanduId: "pos-anggrek-07",
    maskedName: "Ananda N*** T***",
    parentName: "Ibu Fitriani",
    gender: "Laki-laki",
    ageMonths: 9,
    dob: "4 Februari 2026",
    phone: "081944455566",
    addressRtRw: "RT 04 / RW 07",
    nextControl: "10 Desember 2026",
    allergies: "Tidak ada riwayat alergi.",
    referred: false,
    visits: [
      {
        id: "v-006-1",
        date: "7 November 2026",
        shortDate: "07 Nov 2026",
        ageMonths: 9,
        bb: 8.9,
        tb: 72.1,
        lila: 14.1,
        lk: 44.8,
        given: ["PCV (Pneumokokus)"],
        status: "Normal",
      },
    ],
  },
];

export const INITIAL_LITERACY_ARTICLES: LiteracyArticle[] = [
  {
    id: "art-1",
    category: "Pencegahan Stunting",
    readTime: "3 mnt baca",
    date: "02 Des 2026",
    published: true,
    title: "Pencegahan Stunting Berbasis Pangan Lokal Kota Cilegon",
    summary:
      "Memanfaatkan ikan kembung, telur, tempe, dan sayuran segar pasar lokal untuk protein harian balita.",
    content: [
      "Stunting terjadi akibat kekurangan gizi kronis dalam 1.000 Hari Pertama Kehidupan (HPK). Pencegahannya tidak harus bergantung pada produk mahal: bahan pangan lokal Kota Cilegon seperti ikan kembung, ikan tongkol, telur ayam, dan hati ayam sangat kaya protein hewani dan zat besi.",
      "Tambahkan satu porsi protein hewani di setiap jadwal makan utama balita sejak usia 6 bulan. Pastikan sanitasi air bersih dan kebiasaan cuci tangan pakai sabun sebelum menyiapkan MPASI.",
      "Pantau tinggi badan menurut umur (TB/U) secara rutin setiap bulan di Posyandu agar tanda perlambatan pertumbuhan linier terdeteksi lebih awal.",
    ],
  },
  {
    id: "art-2",
    category: "Nutrisi 1000 HPK",
    readTime: "4 mnt baca",
    date: "25 Nov 2026",
    published: true,
    title: "Panduan MPASI 6–24 Bulan: Tekstur, Porsi & Jadwal Makan",
    summary:
      "Cara menaikkan tekstur makanan secara bertahap agar anak lahap dan berat badan naik sesuai pita hijau.",
    content: [
      "Usia 6–8 bulan: berikan bubur kental/lumat 2–3 kali sehari sebanyak 2–3 sendok makan hingga bertahap menjadi setengah mangkuk 250 ml, ditambah 1–2 kali selingan sehat.",
      "Usia 9–11 bulan: naikkan tekstur menjadi makanan cincang halus atau dicacah yang mudah digenggam anak, 3–4 kali makan utama per hari.",
      "Usia 12–24 bulan: anak sudah dapat mengonsumsi makanan keluarga yang dipotong kecil dengan bumbu lembut. Lanjutkan pemberian ASI hingga usia 2 tahun.",
    ],
  },
  {
    id: "art-3",
    category: "Imunisasi Dasar",
    readTime: "3 mnt baca",
    date: "18 Nov 2026",
    published: true,
    title: "Jadwal Imunisasi Dasar Lengkap & Bulan Vitamin A",
    summary:
      "Ringkasan jadwal Polio, BCG, DPT-HB-Hib, Campak/MR, PCV, serta pemberian kapsul Vitamin A Biru & Merah.",
    content: [
      "Imunisasi dasar lengkap di Posyandu melindungi anak dari penyakit menular berbahaya. Pastikan bayi mendapat BCG & Polio 1 (usia 1 bulan), DPT-HB-Hib, PCV & Polio bertahap (usia 2–4 bulan), serta Campak/MR (usia 9 dan 18 bulan).",
      "Vitamin A diberikan gratis setiap Februari dan Agustus: kapsul Biru (100.000 IU) untuk bayi 6–11 bulan, dan kapsul Merah (200.000 IU) untuk balita 12–59 bulan.",
      "Selalu bawa Buku KIA saat berkunjung ke Posyandu agar catatan fisik dan KMS Digital KILA tetap sinkron.",
    ],
  },
  {
    id: "art-4",
    category: "Berita Posyandu",
    readTime: "2 mnt baca",
    date: "10 Nov 2026",
    published: true,
    title: "Digitalisasi Sekali Catat Kader Posyandu di Kelurahan Jombang",
    summary:
      "Mengurangi beban salin ulang buku register bulanan sehingga kader punya lebih banyak waktu konseling ibu.",
    content: [
      "Melalui inisiatif pengabdian masyarakat Universitas Pertamina bersama kader Posyandu Kota Cilegon, pencatatan penimbangan kini dapat dilakukan dalam satu alur kerja tanpa menyalin ulang ke berbagai buku register.",
      "Orang tua dapat memantau grafik pertumbuhan anak secara mandiri dari rumah menggunakan nomor telepon terdaftar dan verifikasi kode OTP tanpa perlu membuat akun.",
    ],
  },
];

export const INITIAL_HOW_IT_WORKS: HowItWorksStep[] = [
  {
    id: "hiw-1",
    roleTag: "Orang Tua / Wali",
    stepNumber: "01",
    title: "Cek KMS Digital Tanpa Buat Akun",
    description:
      "Masukkan Nomor Telepon/WhatsApp yang didaftarkan saat kunjungan Posyandu, verifikasi 6 digit Kode OTP, dan lihat kurva WHO anak secara langsung dengan identitas disamarkan.",
  },
  {
    id: "hiw-2",
    roleTag: "Kader Posyandu",
    stepNumber: "02",
    title: "Sekali Catat & Mode Draf Offline",
    description:
      "Input BB, TB, LiLA, Lingkar Kepala, serta centang imunisasi dalam satu layar. Sistem menghitung Z-score WHO otomatis dan tetap berjalan saat balai Posyandu minim sinyal.",
  },
  {
    id: "hiw-3",
    roleTag: "Mitra Puskesmas & Administrator",
    stepNumber: "03",
    title: "Rekap Otomatis & Tindak Lanjut Rujukan",
    description:
      "Data kunjungan otomatis membentuk register bulanan anonim, mendeteksi balita berisiko (< −2 SD), dan dapat diekspor ke CSV untuk pelaporan Puskesmas tanpa salin ulang.",
  },
];

export const INITIAL_WHO_STANDARDS: WhoStandardsConfig = {
  referenceDoc:
    "Permenkes RI No. 2 Tahun 2020 tentang Standar Antropometri Anak (Kurva Pertumbuhan WHO 2006)",
  severeCutoff: -3.0,
  riskCutoff: -2.0,
  watchCutoff: -1.5,
  overCutoff: 2.0,
  clinicalDisclaimer:
    "Hasil kalkulasi Z-score berdasarkan kurva standar antropometri WHO merupakan indikasi skrining awal untuk membantu pemantauan kader dan orang tua, BUKAN diagnosis medis final. Konfirmasikan hasil dengan Bidan Desa atau Dokter Puskesmas.",
};

export const INITIAL_SOCIAL_IMPACT_METRICS: SocialImpactMetrics = {
  regionLabel: "Kota Cilegon",
  immunizationCoveragePct: 86,
  immunizationCoverageDetail: "516 dari 600 balita (simulasi)",
  serviceReachPct: 80,
  serviceReachDetail: "600 dari 750 sasaran",
  baseInterventionCount: 48,
  totalRiskTargetCount: 60,
  stuntingTrendTitle: "Tren Risiko Pendek TB/U (Sep–Nov 2026)",
  stuntingTrendSubtitle:
    "Persentase balita dengan indikator TB/U < −2 SD pada simulasi 12 Posyandu.",
  stuntingTrends: [
    { month: "Sep 2026", percentage: 14, barWidth: "70%" },
    { month: "Okt 2026", percentage: 12, barWidth: "60%" },
    { month: "Nov 2026", percentage: 10, barWidth: "50%" },
  ],
  simulationDisclaimer:
    "Catatan: Angka simulasi ilustratif untuk perencanaan program, bukan statistik resmi pemerintah/WHO.",
  privacyNotice:
    "Mitra CSR hanya mengakses statistik makro per kelurahan/Posyandu tanpa nama anak, nomor telepon, maupun identitas keluarga.",
  partnershipSchemes: [
    {
      id: "partner-b2g",
      title: "1. Mitra Puskesmas & Pemerintah Daerah (B2G)",
      description:
        "Supervisi rekap otomatis seluruh Posyandu kelurahan, peringatan dini growth faltering, dan standar rujukan klinis.",
    },
    {
      id: "partner-csr",
      title: "2. Program CSR Industri Kota Cilegon",
      description:
        "Penyaluran tepat sasaran PMT pangan lokal protein hewani dan alat antropometri digital berbasis data agregat RW yang terukur.",
    },
  ],
};

export const DEMO_PARENT_PHONES: DemoParentPhoneItem[] = [
  { phone: "081234567890", label: "081234567890 (Ibu Rina • 2 Anak)" },
  { phone: "081298765432", label: "081298765432 (Ibu Dewi • Melati RW 04)" },
  { phone: "085722233344", label: "085722233344 (Ibu Maya • Mawar RW 02)" },
];
