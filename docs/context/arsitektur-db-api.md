# Arsitektur Database & Kontrak REST API — KILA Posyandu

> **Blueprint Teknis** untuk migrasi penuh 18 halaman (`ADR-002` s.d. `ADR-007`).  
> Stack: **Next.js `16.5.1` (App Router)** · **Neon PostgreSQL** · **Prisma ORM** · **Better Auth** · **REST Route Handlers (`src/app/api/**`)\*\*.  
> Seluruh data pengembangan & seed wajib berupa data fiktif/sintetis (UU PDP).

---

## 1. Skema Tabel Database (Prisma / PostgreSQL)

### A. Autentikasi & Sesi (Better Auth + Prisma Adapter)

| Model          | Field Inti                                                                                                                        | Keterangan / Relasi                                                                                      |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `User`         | `id`, `name`, `email` _(unique)_, `emailVerified`, `image?`, `role` (`KADER` \| `ADMIN`), `posyanduId?`, `createdAt`, `updatedAt` | `posyanduId` wajib untuk `KADER`, `null` untuk `ADMIN`. Relasi ke `Posyandu?`, `Session[]`, `Account[]`. |
| `Session`      | `id`, `userId`, `token` _(unique)_, `expiresAt`, `ipAddress?`, `userAgent?`, `createdAt`, `updatedAt`                             | Dikelola Better Auth (`HttpOnly`, `Secure` di prod, `SameSite`).                                         |
| `Account`      | `id`, `userId`, `accountId`, `providerId`, `password?` _(hashed)_, `createdAt`, `updatedAt`                                       | Menyimpan kredensial ter-hash dari Better Auth (tidak ada _plain text_).                                 |
| `Verification` | `id`, `identifier`, `value`, `expiresAt`, `createdAt`, `updatedAt`                                                                | Tabel standar Better Auth.                                                                               |

### B. Domain Multi-Posyandu & Layanan Kesehatan

| Model          | Field Inti                                                                                                                                                                                                                                                                                                        | Keterangan / Relasi                                                                                                                                                                     |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Posyandu`     | `id`, `code` _(unique)_, `name`, `rw`, `kelurahan`, `kecamatan`, `city`, `address`, `isActive`, `createdAt`                                                                                                                                                                                                       | Tidak di-_hardcode_ hanya 1 RW/kota agar siap direplikasi.                                                                                                                              |
| `Child`        | `id`, `kmsCode` _(unique)_, `fullName`, `maskedName`, `gender` (`L` \| `P`), `birthDate`, `guardianName`, `guardianPhoneHash`, `guardianPhoneLast4`, `allergies?`, `posyanduId`, `consentGiven` _(bool)_, `consentAt`, `consentTextVersion`, `createdAt`                                                          | `guardianPhoneHash` dipakai untuk lookup OTP KMS agar nomor tidak terekspos terbuka. Nama asli tidak pernah dikirim ke endpoint publik.                                                 |
| `Visit`        | `id`, `clientMutationId?` _(unique)_, `childId`, `posyanduId`, `recordedById` (`User`), `visitDate`, `ageMonths`, `weightKg`, `heightCm`, `headCircCm?`, `muacCm?` _(LiLA)_, `zBbu`, `zTbu`, `zBbtb`, `statusBbu`, `statusTbu`, `statusBbtb`, `whoVersion`, `givenItems` _(JSON/string[])_, `notes?`, `createdAt` | `clientMutationId` menjamin idempotensi saat sinkronisasi antrean _offline_ (`localStorage`). Nilai Z-score dihitung ulang di server oleh `whoCalculator.ts` (deterministik, bukan AI). |
| `Referral`     | `id`, `childId`, `visitId?`, `posyanduId`, `markedById` (`User`), `reason`, `targetFacility` _(Puskesmas / RSUD)_, `status` (`OPEN` \| `FOLLOWED_UP` \| `CLOSED`), `notes?`, `createdAt`, `updatedAt`                                                                                                             | Dipakai Admin Puskesmas / Bidan untuk menandai tindak lanjut balita berisiko.                                                                                                           |
| `OtpChallenge` | `id`, `phoneHash`, `codeHash`, `expiresAt`, `attempts`, `maxAttempts`, `consumedAt?`, `ipAddress?`, `createdAt`                                                                                                                                                                                                   | Verifikasi KMS Digital mode demo server-side (hash OTP, _expiry_ singkat, batas percobaan, anti-_enumeration_).                                                                         |

### C. Stok, Jadwal & Konten CMS Admin

| Model            | Field Inti                                                                                                                                                              | Keterangan / Relasi                                                                                            |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `MasterStock`    | `id`, `code` _(unique)_, `name`, `category` (`VAKSIN` \| `VITAMIN` \| `OBAT`), `unit`, `minAgeMonths?`, `description?`, `isActive`, `createdAt`                         | Dikelola eksklusif oleh `ADMIN`; menjadi sumber _dropdown_ stok Kader.                                         |
| `PosyanduStock`  | `id`, `posyanduId`, `masterStockId`, `quantity`, `lowThreshold`, `status` (`TERSEDIA` \| `TERBATAS` \| `HABIS`), `updatedById`, `updatedAt`                             | Unique constraint `(posyanduId, masterStockId)`.                                                               |
| `Schedule`       | `id`, `posyanduId`, `title`, `eventDate`, `startTime`, `endTime`, `location`, `notes?`, `status` (`TERJADWAL` \| `SELESAI` \| `DIBATALKAN`), `createdById`, `updatedAt` | Sinkron langsung ke halaman publik `/jadwal` dan kalender/timeline `/kader/jadwal`.                            |
| `Article`        | `id`, `slug` _(unique)_, `title`, `category`, `excerpt`, `content`, `referenceSource?`, `isPublished`, `authorId`, `publishedAt?`, `updatedAt`                          | Dikelola `ADMIN` (`/admin/literasi`), tampil di `/literasi`.                                                   |
| `HowItWorksStep` | `id`, `stepOrder`, `title`, `description`, `audience` (`PUBLIK` \| `KADER` \| `PUSKESMAS`), `isActive`, `updatedAt`                                                     | Dikelola `ADMIN` (`/admin/cara-kerja`), tampil di `/cara-kerja`.                                               |
| `WhoStandard`    | `id`, `indicator` (`BBU` \| `TBU` \| `BBTB`), `version`, `lowThresholdSd`, `highThresholdSd`, `label`, `note`, `updatedById`, `updatedAt`                               | Metadata/ambang skrining mengacu Permenkes No. 2/2020; tampil di `/admin/standar-who` & disclaimer kalkulator. |

---

## 2. Daftar Endpoint REST API (`src/app/api/**`) & Matriks RBAC

_Keterangan Akses:_ **`Publik`** (tanpa login) · **`Kader`** (wajib sesi `KADER`, dibatasi ke `session.user.posyanduId`) · **`Admin`** (wajib sesi `ADMIN`, lintas Posyandu).

### A. Autentikasi

| Method & Endpoint        | Akses         | Fungsi                                                       |
| ------------------------ | ------------- | ------------------------------------------------------------ |
| `ALL /api/auth/[...all]` | Publik / Sesi | Handler resmi Better Auth (daftar, masuk, keluar, cek sesi). |

### B. Portal Publik (Tanpa Identitas Anak Terbuka)

| Method & Endpoint                  | Akses                   | Fungsi                                                                                                                                                                   |
| ---------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /api/public/posyandu`         | Publik                  | Daftar Posyandu aktif (untuk filter jadwal & dropdown daftar kader).                                                                                                     |
| `GET /api/public/schedules`        | Publik                  | Jadwal Posyandu terdekat/bulanan (filter `posyanduId`, `month`).                                                                                                         |
| `GET /api/public/stocks`           | Publik                  | Ketersediaan stok imunisasi/vitamin per Posyandu.                                                                                                                        |
| `GET /api/public/articles`         | Publik                  | Daftar artikel literasi yang `isPublished = true`.                                                                                                                       |
| `GET /api/public/articles/[slug]`  | Publik                  | Detail satu artikel literasi.                                                                                                                                            |
| `GET /api/public/how-it-works`     | Publik                  | Tahapan aktif halaman Cara Kerja.                                                                                                                                        |
| `GET /api/public/impact-summary`   | Publik                  | Statistik **agregat & anonim** untuk `/mitra` (tanpa data individu).                                                                                                     |
| `POST /api/public/kms/request-otp` | Publik _(rate-limited)_ | Membuat `OtpChallenge` ter-hash. Respons generik (anti-_enumeration_); di mode demo mengembalikan `demoOtp` hanya bila `NODE_ENV !== "production"` atau flag demo aktif. |
| `POST /api/public/kms/verify-otp`  | Publik _(rate-limited)_ | Verifikasi kode OTP → mengembalikan data KMS **tersamarkan** (`maskedName`, riwayat antropometri, Z-score WHO, disclaimer skrining awal).                                |

### C. Manajemen Kader (Terkunci ke `session.user.posyanduId`)

| Method & Endpoint                  | Akses | Fungsi                                                                                                                             |
| ---------------------------------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/kader/children`          | Kader | Cari/filter daftar balita di Posyandu milik kader.                                                                                 |
| `POST /api/kader/children`         | Kader | Tambah balita baru (wajib `consentGiven: true`, UU PDP).                                                                           |
| `GET /api/kader/visits`            | Kader | Riwayat kunjungan di Posyandu milik kader.                                                                                         |
| `POST /api/kader/visits`           | Kader | Input **Sekali Catat**; server menghitung ulang Z-score WHO dan mendukung `clientMutationId` untuk sinkronisasi antrean _offline_. |
| `GET /api/kader/stocks`            | Kader | Daftar stok Posyandu milik kader + katalog `MasterStock` aktif.                                                                    |
| `POST /api/kader/stocks`           | Kader | Tambah jenis stok baru dari dropdown `masterStockId`.                                                                              |
| `PATCH /api/kader/stocks/[id]`     | Kader | Ubah jumlah/status stok milik Posyandu sendiri.                                                                                    |
| `GET /api/kader/schedules`         | Kader | Daftar jadwal Posyandu milik kader.                                                                                                |
| `POST /api/kader/schedules`        | Kader | Buat jadwal baru.                                                                                                                  |
| `PATCH /api/kader/schedules/[id]`  | Kader | Ubah jadwal.                                                                                                                       |
| `DELETE /api/kader/schedules/[id]` | Kader | Hapus/batalkan jadwal.                                                                                                             |
| `GET /api/kader/reports`           | Kader | Ringkasan & register anonim bulanan Posyandu sendiri.                                                                              |
| `GET /api/kader/reports/export`    | Kader | Unduh `.csv` register anonim (dengan sanitasi _formula injection_).                                                                |

### D. CMS & Monitoring Administrator Puskesmas

| Method & Endpoint                                                                | Akses | Fungsi                                                                                     |
| -------------------------------------------------------------------------------- | ----- | ------------------------------------------------------------------------------------------ |
| `GET /api/admin/monitoring`                                                      | Admin | KPI lintas Posyandu, filter `posyanduId`/`month`, daftar balita berisiko & status rujukan. |
| `GET /api/admin/monitoring/export`                                               | Admin | Unduh `.csv` laporan lintas wilayah (sanitasi _formula injection_).                        |
| `POST /api/admin/referrals`                                                      | Admin | Tandai rujukan balita berisiko ke Puskesmas/RSUD.                                          |
| `PATCH /api/admin/referrals/[id]`                                                | Admin | Perbarui status tindak lanjut rujukan.                                                     |
| `GET/POST /api/admin/posyandu` · `PATCH /api/admin/posyandu/[id]`                | Admin | CRUD Posyandu binaan.                                                                      |
| `GET/POST /api/admin/master-stocks` · `PATCH /api/admin/master-stocks/[id]`      | Admin | CRUD katalog Master Jenis Stok.                                                            |
| `GET/POST /api/admin/articles` · `PATCH/DELETE /api/admin/articles/[id]`         | Admin | CRUD artikel Literasi.                                                                     |
| `GET/POST /api/admin/how-it-works` · `PATCH/DELETE /api/admin/how-it-works/[id]` | Admin | CRUD tahapan Cara Kerja.                                                                   |
| `GET /api/admin/who-standards` · `PATCH /api/admin/who-standards/[id]`           | Admin | Kelola metadata & ambang referensi WHO (mencatat `updatedById` & `updatedAt`).             |

---

## 3. Aturan Keamanan & Validasi Wajib di Backend

1. **Otorisasi di setiap handler:** cek sesi Better Auth di server; kembalikan `401` bila belum login dan `403` bila `role` atau `posyanduId` tidak sesuai.
2. **Validasi payload & _query param_:** validasi seluruh input (tipe, panjang, rentang antropometri wajar, `consentGiven === true`, `masterStockId` aktif).
3. **Kalkulasi WHO di server:** endpoint `POST /api/kader/visits` selalu menghitung ulang Z-score dari `src/lib/whoCalculator.ts`, tidak percaya nilai Z-score dari klien.
4. **Sanitasi ekspor CSV:** awali nilai teks yang dimulai `=`, `+`, `-`, atau `@` dengan tanda petik tunggal `'` sebelum di-_serialize_ ke CSV.
5. **KMS OTP aman:** simpan hanya hash OTP (`scrypt`/`sha256` dengan _salt_ server), _expiry_ 5 menit, maks. 5 percobaan, _rate limit_ per nomor/IP, dan pesan error seragam.
6. **Cache Next.js `16.5.1`:** karena `cacheComponents: true` aktif di `next.config.ts`, pastikan route `/api/**` dan halaman yang membaca sesi/DB tidak ter-cache secara publik.
