# KILA Posyandu (Kesehatan & Informasi Layanan Ibu & Anak)

> Platform web digitalisasi Posyandu berbasis **Sekali Catat (_Single Point of Entry_)**, transparansi jadwal & stok imunisasi publik, **KMS Digital tanpa akun** (Nomor Telepon + OTP 6 digit), dan dashboard supervisi Puskesmas.  
> Uji coba awal: **Kota Cilegon** _(dirancang multi-Posyandu agar siap direplikasi ke daerah lain tanpa menggandakan sistem nasional ASIK / SATUSEHAT)_.

---

## 1. Arsitektur & Tech Stack

- **Framework:** Next.js `16.5.1` (App Router, `src/`, Turbopack, `cacheComponents: true`, `partialPrefetching: true`) + React `19.3.1` + TypeScript `^5`
- **Styling & UI:** Tailwind CSS `4.3.3` (**Soft Blush Neumorphism**, tipografi _modified Inter_ + `tabular-nums`, target **WCAG 2.1 Level AA**), `lucide-react`
- **Database & ORM:** **Neon Serverless PostgreSQL** + **Prisma ORM `6.19.3`** (`15` model domain)
- **Autentikasi & RBAC:** **Better Auth `1.7.32`** (`prismaAdapter`, cookie sesi `HttpOnly`, peran `KADER` terkunci `posyanduId` & `ADMIN` lintas Posyandu)
- **API & Offline Sync:** **33 REST Route Handlers (`src/app/api/**`)** + antrean offline `localStorage` terisolasi per `userId:posyanduId` dengan idempotensi `clientMutationId`
- **Pengujian:** **Vitest `4.1.12`** (29 unit test: kalkulator WHO deterministik, keamanan/OTP/CSV/validator, dan antrean offline)

Dokumen rujukan teknis & audit:
- [docs/context/proposal-kila.md](docs/context/proposal-kila.md)
- [docs/context/arsitektur-db-api.md](docs/context/arsitektur-db-api.md)
- [docs/context/audit-etika-AI.md](docs/context/audit-etika-AI.md)
- [docs/context/changelog-keputusan.md](docs/context/changelog-keputusan.md)
- [docs/context/timeline-pengembangan.md](docs/context/timeline-pengembangan.md)

---

## 2. Peta 18 Halaman Aplikasi

- **Portal Publik (8 halaman):** `/` (Beranda), `/tentang`, `/cara-kerja`, `/cek-kms` (Phone + OTP 6 digit & grafik WHO), `/jadwal`, `/literasi`, `/mitra` (statistik agregat anonim), `/login`.
- **Panel Kader Posyandu (4 halaman — RBAC `KADER`):** `/kader/sekali-catat` (stepper ramah kader senior + mode draf offline), `/kader/stok`, `/kader/jadwal`, `/kader/rekap` (+ ekspor `.csv` anonim).
- **Dashboard CMS Administrator Puskesmas (6 halaman — RBAC `ADMIN`):** `/admin` (monitoring lintas Posyandu, rujukan, & ekspor `.csv`), `/admin/posyandu`, `/admin/master-stok`, `/admin/literasi`, `/admin/cara-kerja`, `/admin/standar-who`.

---

## 3. Setup Pengembangan Lokal

### Prasyarat
- **Node.js `24.x`** (disarankan `24.24.0`) & npm `11+`
- Database **PostgreSQL** (Neon _free-tier_ atau lokal)

### Langkah Instalasi

1. **Salin template variabel lingkungan** (jangan pernah commit `.env` atau `.env.local`):
   - Salin `.env.example` menjadi `.env` (dibaca Prisma CLI) dan `.env.local` (dibaca Next.js), lalu isi dengan kredensial Neon PostgreSQL dan secret acak minimal 32 karakter Anda sendiri:
     - `DATABASE_URL` (pooled Neon URL)
     - `DATABASE_URL_UNPOOLED` (direct/unpooled Neon URL untuk migrasi)
     - `BETTER_AUTH_SECRET`
     - `BETTER_AUTH_URL` (`http://localhost:3000` di lokal)
     - `KILA_DEMO_OTP_MODE` (`"true"` hanya saat mode demo presentasi)
2. **Pasang dependency & generate Prisma Client:**
   ```bash
   npm install
   ```
   *(Script `postinstall` otomatis menjalankan `prisma generate`.)*
3. **Jalankan migrasi & seed data fiktif/sintetis:**
   ```bash
   npm run db:migrate
   npm run db:seed
   ```
   *(Kredensial akun demo lokal hanya dicetak ke stdout terminal saat `db:seed` dijalankan.)*
4. **Jalankan server pengembangan:**
   ```bash
   npm run dev
   ```
   Buka `http://localhost:3000`.

### Daftar Script `package.json`

| Script | Fungsi |
| --- | --- |
| `npm run dev` | Menjalankan server pengembangan Next.js (Turbopack) |
| `npm run build` | Build produksi Next.js `16.5.1` |
| `npm run start` | Menjalankan hasil build produksi |
| `npm run lint` | Menjalankan ESLint |
| `npm run test` | Menjalankan seluruh unit test Vitest (`vitest run`) |
| `npm run db:generate` | Regenerasi Prisma Client |
| `npm run db:migrate` | Menjalankan `prisma migrate dev` |
| `npm run db:seed` | Mengisi database dengan data fiktif/sintetis secara idempoten |

---

## 4. Kepatuhan Privasi (UU PDP) & Disclaimer Medis WHO

- **UU No. 27 Tahun 2022 (UU PDP):** Seluruh data pengembangan dan pengujian wajib berupa **data fiktif/sintetis**. Identitas anak di portal publik dan KMS Digital selalu disamarkan (`maskedName`), nomor telepon disimpan ter-hash (`guardianPhoneHash`), dan pendaftaran balita baru mewajibkan persetujuan eksplisit (`consentGiven: true`).
- **Kalkulator WHO Bukan AI:** Perhitungan indikator `BB/U`, `TB/U`, dan `BB/TB` di `src/lib/whoCalculator.ts` adalah **algoritma deterministik** mengacu pada **Permenkes RI No. 2 Tahun 2020** (Kurva Pertumbuhan WHO 2006) — **bukan AI/ML**. Hasil skrining merupakan **indikasi skrining awal**, bukan diagnosis klinis final; keputusan medis tetap berada pada Bidan Desa, Tenaga Gizi, atau Dokter Puskesmas.

---

## 5. Checklist Deploy Vercel (Target Demo `2027-01-07`)

### A. Environment Variables Wajib di Vercel (Production & Preview)
- `DATABASE_URL` — Connection string pooled Neon PostgreSQL (`?sslmode=require`)
- `DATABASE_URL_UNPOOLED` — Connection string direct/unpooled Neon PostgreSQL
- `BETTER_AUTH_SECRET` — String acak aman minimal 32 karakter (berbeda dari lokal)
- `BETTER_AUTH_URL` — URL produksi (mis. `https://kila-posyandu.vercel.app`). *(Catatan: `src/lib/auth.ts` juga mendukung `VERCEL_PROJECT_PRODUCTION_URL` & `VERCEL_URL` untuk Preview URL.)*
- `KILA_DEMO_OTP_MODE` — Set `"true"` khusus selama periode demo presentasi agar banner OTP demo tampil (set `"false"` atau hapus di produksi nyata).

### B. Build & Database
- Pastikan `"postinstall": "prisma generate"` aktif di `package.json` (sudah terpasang).
- Pastikan migrasi Prisma sudah diterapkan ke Neon (`npx prisma migrate deploy`) dan seed sintetis sudah dijalankan (`npm run db:seed`) sebelum demo.

### C. Urutan Smoke Test Pasca-Deploy
1. `GET /api/health` → harus mengembalikan `200` dengan `{"status":"ok","db":"connected",...}`.
2. `GET /api/public/posyandu` → harus mengembalikan daftar Posyandu aktif (`200`) tanpa data pribadi anak.
3. `/cek-kms` → uji permintaan & verifikasi OTP 6 digit; pastikan hanya `maskedName`, grafik WHO, dan disclaimer non-AI yang tampil.
4. Uji RBAC negatif (`401`/`403`) → akses `/kader/sekali-catat` dan `/admin` tanpa login harus redirect ke `/login`; login `KADER` membuka `/admin` harus mendapat layar `403`, dan sebaliknya.
5. `/kader/sekali-catat` → uji toggle **Mode Offline**, simpan kunjungan ke antrean `localStorage`, matikan mode offline, lalu klik **Sinkronkan Ulang** (pastikan idempoten tanpa duplikasi) dan **Bersihkan yang Tersinkron**.
6. `/kader/rekap` & `/admin` → uji ekspor `.csv` tersanitasi dan pembaruan status rujukan Puskesmas.

---

## Lisensi

Hak cipta dilindungi (**All Rights Reserved** — lihat [LICENSE](LICENSE)). Tim Pengembang KILA / Universitas Pertamina.
