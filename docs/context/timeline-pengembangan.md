# Timeline Kronologis Pengembangan — KILA Posyandu

> **Dokumen Audit & Traceability Proyek** (`meuthrina/kila-posyandu`).  
> Mencatat kronologi pengembangan dari inisiasi sampai _fullstack_, integrasi database, pengujian, dan _deployment_ menuju presentasi & demo **7 Januari 2027**.  
> **Pemisahan peran dokumen (Keputusan ADR-001):**
>
> - `docs/context/timeline-pengembangan.md` _(file ini)_: kronologi **apa yang dikerjakan, file berubah, dampak, & bukti verifikasi**.
> - `docs/context/changelog-keputusan.md`: alasan di balik **keputusan arsitektur/bisnis** (_decision record_ / ADR).
> - `AI_LOG.md`: detail **prompt, alat/model AI, dan tinjauan manusia** untuk setiap tugas yang dibantu AI.

---

## Snapshot Stack & Lingkungan Aktual (per 28 Desember 2026)

| Komponen                 | Kondisi Saat Ini                                                                        | Target Arsitektur (ADR-002 s.d. ADR-007)                                                             |
| ------------------------ | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Framework                | Next.js `16.5.1` (App Router, `src/`), React `19.3.1`, TypeScript `^5`                  | Tetap; periksa `node_modules/next/dist/docs/` sebelum menambah API/konfigurasi dinamis               |
| Styling & UI             | Tailwind CSS `4.3.3` + `@tailwindcss/turbopack` `4.3.3`, `lucide-react` `^1.92.0`       | Tetap (_Soft Blush Neumorphism_, _modified Inter_, WCAG 2.1 AA)                                      |
| Konfigurasi Next.js      | `cacheComponents: true`, `partialPrefetching: true`, `experimental.agentFeedback: true` | Audit dampak `cacheComponents` pada route dinamis (`cookies()`, DB query, `/api/**`)                 |
| Script `package.json`    | `dev`, `build`, `start`, `lint` _(belum ada script `test` / `prisma`)_                  | Tambah script `test` (unit test WHO & helper keamanan) serta migrasi/seed Prisma                     |
| Database & ORM           | _Mock data_ (`src/data/mockKila.ts`) + `KilaContext.tsx` + `localStorage`               | **Neon** (Serverless PostgreSQL, _free-tier_) + **Prisma ORM**                                       |
| Autentikasi & RBAC       | Simulasi _hardcoded_ (`kader`/`kader123`, `admin`/`admin123`)                           | **Better Auth** (adapter Prisma + PostgreSQL, _role_ `kader`\|`admin`, `posyanduId`)                 |
| OTP KMS Digital          | Verifikasi OTP simulasi di sisi klien + _masking_ identitas                             | OTP 6 digit _server-side_ mode demo (hash di DB, _expiry_, _rate limit_, anti-_enumeration_)         |
| Mode _Offline_ Kader     | Draf lokal `localStorage`                                                               | `localStorage` + _sync queue_ (`pending`/`synced`/`failed`) ke REST API                              |
| Pola API & Cakupan       | Belum ada `src/app/api/**`                                                              | REST Route Handlers (`src/app/api/**`) — **migrasi seluruh 18 halaman** (8 publik, 4 kader, 6 admin) |
| Lisensi Repo (`LICENSE`) | Kosong (0 byte)                                                                         | **All Rights Reserved** — Tim Pengembang KILA / Universitas Pertamina                                |
| Linter                   | ESLint `^10`, `eslint-config-next` `16.5.1`                                             | Tetap; wajib lolos `lint`, `tsc --noEmit`, `build`, & `test`                                         |
| Deployment               | `kila-posyandu.vercel.app` (terhubung ke GitHub `main`)                                 | Tetap; tambah _environment variables_ Neon & Better Auth di Vercel                                   |

---

## Aturan Pembaruan Wajib (Untuk Agent IDE & Tim)

1. **Append-only (kronologis):** tambahkan baris baru setiap selesai satu tahap/fitur/perbaikan. Jangan menghapus atau menulis ulang riwayat lama; bila ada revisi/rollback, buat entri baru dan rujuk ID sebelumnya (mis. `Revisi dari T-04`).
2. **Dilarang mengarang bukti:** isi _Branch/PR/Commit_, _Tanggal_, _File_, dan _Verifikasi_ hanya dari fakta aktual (`git log`, output terminal `lint`/`tsc`/`test`/`build`, atau uji manual nyata).
3. **Kejujuran status simulasi vs produksi:** tandai tegas mana yang masih simulasi/mock dan mana yang sudah berjalan di server/database.
4. **Sinkron dengan `AI_LOG.md` & `changelog-keputusan.md`:** rujuk entri `AI_LOG.md` untuk pekerjaan berbantuan AI dan nomor `ADR-XXX` bila ada perubahan keputusan desain/arsitektur.
5. **Satu entri = satu perubahan bermakna:** pecah perubahan besar per fitur/modul agar mudah ditinjau dalam Pull Request.

---

## Peta Fase & Target Jadwal

| Fase   | Fokus Utama                                                             | Cakupan Deliverable                                                                                                                                                                                                                                | Status                            | Target                                    |
| ------ | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- | ----------------------------------------- |
| Fase 0 | Inisiasi repo, prototipe _frontend_ v1, setup docs & aturan `AGENTS.md` | Repo, deploy awal, 18 halaman UI, `proposal-kila.md`, `audit-etika-ai.md`, `AGENTS.md`, `timeline-pengembangan.md`, `changelog-keputusan.md`, `LICENSE`                                                                                            | Berjalan _(finalisasi di `T-03`)_ | `2026-12-15` – `2026-12-28`               |
| Fase 1 | Setup infrastruktur                                                     | Setup Neon PostgreSQL, instal Prisma & Better Auth, `.env.example`, `prisma.ts`, `auth.ts`, `auth-client.ts`, draf `schema.prisma`, cek `next.config.ts` (`cacheComponents`)                                                                       | Direncanakan                      | `2026-12-28` – `2026-12-29`               |
| Fase 2 | Skema DB penuh, migrasi, _seed_ data fiktif, & _unit test_ WHO          | Model Prisma seluruh domain (User/Session/Account/Verification, Posyandu, Child + Consent, Visit, MasterStock, PosyanduStock, Schedule, Referral, OtpChallenge, Article, HowItWorksStep, WhoStandard), seed sintetis, unit test `whoCalculator.ts` | Direncanakan                      | `2026-12-29` – `2026-12-30`               |
| Fase 3 | REST API, Auth/RBAC server, & OTP KMS Digital                           | `src/app/api/**` untuk Auth (Better Auth), Posyandu, Balita, Kunjungan, Stok/Master Stok, Jadwal, Rekap/Rujukan CSV, KMS OTP (mode demo _server-side_), Literasi, Cara Kerja, Standar WHO; validasi input & RBAC per handler                       | Direncanakan                      | `2026-12-31` – `2027-01-02`               |
| Fase 4 | Integrasi _frontend_ seluruh 18 halaman + _offline sync queue_          | Sambungkan 8 rute publik, 4 rute `/kader/*`, 6 rute `/admin/*` ke API/DB; _sync queue_ `localStorage` (`pending`/`synced`/`failed`) di Sekali Catat; hapus kredensial _hardcoded_ & ketergantungan `mockKila.ts` di _runtime_                      | Direncanakan                      | `2027-01-02` – `2027-01-04`               |
| Fase 5 | Penguatan keamanan, aksesibilitas, & uji simulasi                       | Sanitasi CSV _formula injection_, audit RBAC negatif (401/403), cek OTP _expiry_/_rate limit_, peringatan perangkat bersama `localStorage`, checklist WCAG 2.1 AA, uji skenario simulasi                                                           | Direncanakan                      | `2027-01-04` – `2027-01-05`               |
| Fase 6 | _Deploy_ produksi demo, dokumentasi akhir & _smoke test_                | Set env Vercel + migrasi Neon, _smoke test_ live `kila-posyandu.vercel.app`, finalisasi `README.md`, `AI_LOG.md`, pembaruan status `audit-etika-ai.md`, PR final ke `main`                                                                         | Direncanakan                      | `2027-01-06` _(buffer demo `2027-01-07`)_ |

---

## Log Kronologis Pengembangan

_Keterangan Status:_ `Direncanakan` | `Berjalan` | `Selesai` | `Perlu Validasi` | `Dibatalkan`  
_Keterangan Aspek:_ `UI/UX` · `WHO/Deterministik` · `UU PDP` · `OWASP` · `DB/API` · `Auth/RBAC` · `WCAG` · `HKI/Lisensi` · `Docs/Audit` · `Non-AI`

| ID     | Tanggal (WIB) | Tahap                                       | Branch / PR / Commit                                                   | Penjelasan Pekerjaan                                                                                                                                                                                                                                                                   | File Berubah / Baru                                                                                                                                                                                                   | Hasil / Dampak                                                                                                                                                       | Verifikasi & Bukti                                                                                   | PIC & Ref. AI Log                                          | Aspek Audit                            | Status   |
| ------ | ------------- | ------------------------------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | -------------------------------------- | -------- |
| `T-00` | `2026-12-15`  | Fase 0 — Inisiasi Repo                      | `main` / `0db6ac9` (`first commit`)                                    | Inisiasi proyek Next.js `16.5.1` (App Router, Tailwind CSS `4.3.3`, TypeScript), `.gitignore`, dan file awal repositori publik `meuthrina/kila-posyandu`.                                                                                                                              | `package.json`, `package-lock.json`, `next.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `.gitignore`, `AGENTS.md`, `LICENSE`, `README.md`, `public/*.svg`                                                        | Fondasi proyek lokal & repo publik siap dikembangkan secara kolaboratif.                                                                                             | Commit `0db6ac9` tercatat di `git log`; `LICENSE` masih 0 byte saat inisiasi (akan diisi di `T-03`). | `meuthrina` / N/A                                          | `Docs/Audit`, `HKI/Lisensi`            | Selesai  |
| `T-01` | `2026-12-15`  | Fase 0 — Prototipe Frontend v1              | `feat/frontend-kila-neumorphism` / PR #1 / `7c9b773` → merge `c266e50` | Implementasi antarmuka **KILA Soft Blush Neumorphism** mencakup 8 halaman publik, 4 halaman manajemen kader (termasuk Sekali Catat draf `localStorage`), 6 halaman CMS admin bersidebar, pencarian KMS via Nomor Telepon + OTP simulasi, kalkulator WHO deterministik, dan ekspor CSV. | `src/app/**` (18 `page.tsx`, 3 `layout.tsx`, `globals.css`), `src/components/*.tsx` (8 komponen), `src/context/KilaContext.tsx`, `src/data/mockKila.ts`, `src/lib/whoCalculator.ts`, `AI_LOG.md`, `eslint.config.mjs` | Alur inti prototipe v1 berjalan di `kila-posyandu.vercel.app` memakai _mock data_ dan akun demo sementara (`kader123`/`admin123`).                                   | PR #1 ter-merge (`c266e50`); situs `kila-posyandu.vercel.app` ter-deploy.                            | `meuthrina` (merge: `Iman Dwi Satrio`) / lihat `AI_LOG.md` | `UI/UX`, `WHO/Deterministik`, `UU PDP` | Selesai  |
| `T-02` | `2026-12-21`  | Fase 0 — Setup Konteks & Aturan Agent       | `feat/frontend-kila-neumorphism` / PR #2 / `ee5600b` → merge `c244e7b` | Penambahan konteks bisnis proposal terbaru, pagar pengaman audit etika AI, placeholder `changelog-keputusan.md` (0 byte), serta pembaruan protokol _accountability_ di `AGENTS.md` dengan mempertahankan 3 blok bawaan Next.js.                                                        | `AGENTS.md`, `docs/context/proposal-kila.md`, `docs/context/audit-etika-ai.md`, `docs/context/changelog-keputusan.md` _(0 byte)_                                                                                      | Agent IDE memiliki _single source of truth_ proyek dan wajib mengonfirmasi opsi sebelum eksekusi besar.                                                              | PR #2 lolos 2 _checks_ otomatis & ter-merge ke `main` (`c244e7b`).                                   | `meuthrina` (merge: `Iman Dwi Satrio`) / lihat `AI_LOG.md` | `Docs/Audit`, `UU PDP`, `OWASP`        | Selesai  |
| `T-03` | `2026-12-28`  | Fase 0 — Finalisasi Timeline, ADR & LICENSE | `docs/timeline-adr` _(PR #3 menyusul)_                                 | Penyusunan timeline kronologis pengembangan, pengisian keputusan arsitektur `ADR-001` s.d. `ADR-007` (**Better Auth** final pada `ADR-004`), pengisian `LICENSE` (_All Rights Reserved_), serta pembaruan path & aturan wajib update timeline di `AGENTS.md`.                          | `docs/context/timeline-pengembangan.md`, `docs/context/changelog-keputusan.md`, `LICENSE`, `AGENTS.md`                                                                                                                | Arah _fullstack_ & DB (Neon + Prisma + Better Auth + REST API + OTP server demo + _offline queue_ + migrasi 18 halaman) dan lisensi proyek terkunci dan _traceable_. | `[belum diverifikasi — commit, push, PR #3, dan merge ke main]`                                      | Iman / `[tambahkan entri di AI_LOG.md]`                    | `Docs/Audit`, `HKI/Lisensi`            | Berjalan |

---

## Catatan Detail Per Tahap _(Gunakan untuk Entri Berisiko/Kompleks)_

```markdown
### [T-XX] — Nama Singkat Tahap (YYYY-MM-DD)

- **Konteks / Masalah:** ...
- **Keputusan & Alternatif yang Ditolak:** rujuk `ADR-XXX` di `docs/context/changelog-keputusan.md`
- **Ringkasan Perubahan Teknis / Skema / Endpoint:** ...
- **Risiko / Batasan Tersisa:** ...
- **Langkah Uji Manual / Bukti:** ...
```

---
