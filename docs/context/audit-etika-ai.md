# KILA — Konteks Audit Etika AI & Pengaman Pengembangan

> Dokumen referensi untuk Agent IDE.  
> Selaras dengan **Proposal Raise UP KILA 2026**, **SE Menkominfo No. 9 Tahun 2023**, **UU No. 27/2022 (UU PDP)**, **UU No. 17/2023 (Kesehatan)**, dan **Permenkes No. 2/2020**.  
> Log penggunaan AI aktual disimpan terpisah di root file `AI_LOG.md` (jangan diduplikasi di sini).

---

## 1. Batas Tegas: Apa yang AI vs Bukan AI di KILA

Agent IDE **tidak boleh keliru menyebut atau melabeli kalkulator WHO sebagai fitur AI/ML** di UI, komentar kode, maupun dokumentasi.

| Area / Fitur                                     | Klasifikasi                                | Penjelasan & Fokus Audit                                                                                         |
| ------------------------------------------------ | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| Kalkulator gizi (BB/U, TB/U, BB/TB)              | **Bukan AI** (algoritma deterministik)     | Salah rumus, satuan, usia, jenis kelamin, tabel rujukan, atau pembulatan dapat menyesatkan status skrining.      |
| Form Quick-Record (Sekali Catat)                 | **Bukan AI** (otomatisasi validasi)        | Validasi terlalu longgar menerima data salah; terlalu ketat menghambat pencatatan kader di lapangan.             |
| Rekap bulanan Puskesmas & ekspor CSV             | **Bukan AI** (otomatisasi berbasis aturan) | Risiko salah pemetaan kolom, duplikasi catatan, atau salah filter wilayah/bulan.                                 |
| Portal publik (jadwal & stok)                    | **Bukan AI**                               | Risiko data usang membuat warga datang saat vaksin/vitamin kosong.                                               |
| CMS Admin (standar WHO, master stok, cara kerja) | **Bukan AI** (manajemen konfigurasi)       | Perubahan ambang WHO atau katalog oleh akun tak berwenang bisa memicu kesalahan skrining lintas Posyandu.        |
| Pengembangan kode (IDE Agent / LLM)              | **Ya — AI sebagai alat bantu dev**         | Risiko bug, celah keamanan (XSS/SQLi/IDOR), secret tertulis di kode, dependensi usang, atau lisensi tidak cocok. |
| Konten artikel Literasi (bila dibantu AI)        | **Ya — AI sebagai alat bantu konten**      | Risiko klaim gizi/medis keliru atau tanpa rujukan resmi Kemenkes/WHO.                                            |
| Simulasi pengujian pengguna (persona AI)         | **Ya — AI sebagai alat bantu uji**         | Bias persona: mungkin kurang mewakili kader senior, literasi digital rendah, gawai murah, atau sinyal lemah.     |

---

## 2. Daftar Risiko Utama & Aturan Mitigasi untuk Kode

Skala risiko awal: **Rendah (R)**, **Sedang (S)**, **Tinggi (T)**.

### R1. Kesalahan Algoritma WHO — Risiko S–T

- **Dampak:** salah input, satuan, rentang usia, jenis kelamin, atau pembulatan menghasilkan status gizi/grafik menyesatkan.
- **Aturan implementasi:**
  - Wajib tampilkan **disclaimer** bahwa hasil adalah **indikasi skrining awal berdasarkan referensi WHO / Permenkes No. 2/2020**, bukan diagnosis medis final.
  - Sertakan tanggal ukur, usia (bulan), satuan, dan versi referensi standar pada hasil kalkulasi.
  - Validasi rentang nilai antropometri yang masuk akal (peringatkan jika ekstrem, tanpa menghalangi kasus klinis nyata bila perlu konfirmasi).
  - Buat _unit test_ deterministik lintas usia, jenis kelamin, dan nilai batas (edge cases `-3 SD`, `-2 SD`, median, `+2 SD`, `+3 SD`).

### R2. Kode Bantuan AI Tidak Aman — Risiko T

- **Dampak:** celah otorisasi, XSS/SQLi, _hardcoded secret_, _dependency_ rentan.
- **Aturan implementasi:**
  - Jangan pernah menulis API key, token, atau kredensial produksi di kode/prompt.
  - Sanitasi & validasi input di klien dan (nanti) di server; lindungi ekspor CSV dari _formula injection_ bila nilai diawali `=`, `+`, `-`, `@`.
  - Pastikan RBAC dipisah ketat per peran; ketika _backend_ aktif, otorisasi wajib dicek di server/middleware, bukan hanya menyembunyikan tombol UI.
  - Jalankan `npm run lint`, `npx tsc --noEmit` / type-check, dan `npm run build` sebelum menyatakan perubahan selesai; lakukan review manual sebelum merge PR.

### R3. Kebocoran Data Pribadi (ke AI Eksternal, OTP, & Perangkat Bersama) — Risiko T

- **Dampak:** data kesehatan anak, identitas, atau nomor telepon terekspos keluar kendali sistem.
- **Aturan implementasi:**
  - **Dilarang keras** mengirim data pribadi nyata, isi _database_ asli, atau kredensial ke prompt/agent AI. Gunakan data _dummy_/sintetis saja.
  - Jangan menampilkan nama lengkap, nomor telepon, atau status gizi anak di portal publik; selalu gunakan _masking_ pada KMS Digital.
  - **OTP & Phone lookup (saat backend aktif):** terapkan masa berlaku OTP pendek, batas percobaan verifikasi, _rate limiting_ per nomor/IP, dan pesan error generik agar mencegah _enumeration_ nomor telepon.
  - **Draf offline `localStorage`:** tampilkan peringatan agar kader tidak menyimpan data sensitif permanen di perangkat bersama; bersihkan/hapus draf lokal yang sudah tersinkronisasi atau saat _logout_ (dengan konfirmasi jika masih ada draf belum tersinkron).

### R4. Bias Persona AI & Kesenjangan Digital — Risiko S

- **Dampak:** UI/UX tidak ramah kader senior, layar kecil, gawai _entry-level_, atau koneksi lemah.
- **Aturan implementasi:**
  - Pertahankan desain _mobile-first_, ringan, kontras tinggi (**WCAG 2.1 Level AA**), ukuran tombol/stepper besar, dan alur input sesedikit mungkin.
  - Uji simulasi wajib menyertakan skenario ekstrem: ponsel lambat, koneksi terputus (_offline draft_), salah ketik desimal (koma vs titik), dan literasi digital rendah.

### R5. Lisensi, HKI, & Akurasi Konten AI — Risiko S

- **Dampak:** kode/aset/pustaka menyerupai karya berhak cipta tanpa izin atau artikel literasi memuat informasi kesehatan keliru.
- **Aturan implementasi:**
  - Cek lisensi setiap _package_, font, ikon, dan aset baru sebelum dipasang; gunakan sumber resmi dan cantumkan atribusi bila diwajibkan.
  - Konten artikel Literasi Kesehatan yang dibantu AI wajib ditandai untuk review manusia dan mengacu pada sumber resmi (Kemenkes/WHO), bukan dianggap fakta medis otomatis.
  - Catat file/perubahan penting hasil bantuan AI di `AI_LOG.md` beserta verifikasi manusianya.

---

## 3. Penyelarasan dengan 9 Nilai SE Menkominfo No. 9 Tahun 2023

| Nilai Etika AI                         | Penerapan di KILA                                                                                                                                                                        |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Inklusivitas & Aksesibilitas           | Web responsif ringan (tanpa instalasi), WCAG 2.1 AA, tombol ramah kader senior, mode draf _offline_.                                                                                     |
| Kemanusiaan                            | Kalkulasi WHO hanya skrining pendukung; keputusan klinis/rujukan tetap di bidan/dokter/nakes.                                                                                            |
| Keamanan & Perlindungan Data Pribadi   | Tanpa data nyata ke AI, _masking_ KMS, Phone + OTP, consent UU PDP, RBAC, sanitasi input, target _hashing_ sandi & keamanan API.                                                         |
| Transparansi                           | `AI_LOG.md` aktif, penjelasan sifat deterministik kalkulator WHO, label data simulasi/ilustrasi.                                                                                         |
| Kredibilitas & Akuntabilitas           | Unit test WHO, review kode via PR, lint/build check, penanggung jawab manusia pada setiap commit.                                                                                        |
| Kekayaan Intelektual                   | Audit lisensi _dependency_/ikon/aset dan ToS alat AI; rencana pendaftaran Hak Cipta Program Komputer & Merek.                                                                            |
| Pembangunan & Lingkungan Berkelanjutan | Aplikasi web hemat _bandwidth_ & daya untuk gawai _entry-level_, _free-tier_ efisien selama proyek, kode modular agar mudah dirawat tim PKM (mengurangi limbah _rewrite_/infrastruktur). |

---

## 4. Status Bukti Aktual: Prototipe v1 vs Target Backend/Produksi

- **Repositori & Deploy:** `github.com/meuthrina/kila-posyandu` | `kila-posyandu.vercel.app`

| Kontrol / Komponen                 | Status Implementasi Full-Stack (Fase 5)                                                       | Peningkatan Tahap Produksi Nyata (Pasca-Demo)                                                     |
| ---------------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Kalkulator WHO (BB/U, TB/U, BB/TB) | Deterministik server & klien (`src/lib/whoCalculator.ts`) + 13 unit test batas `-3` s.d. `+3 SD`. | Verifikasi silang klinis berkala terhadap lampiran resmi Permenkes No. 2/2020.                    |
| Autentikasi & RBAC                 | Better Auth + Prisma (`scrypt`), cookie `HttpOnly`, guard server `401`/`403` & guard UI.      | Batasi pendaftaran publik akun `KADER` dengan alur persetujuan/aktivasi oleh `ADMIN` Puskesmas.   |
| KMS Digital (No. Telepon + OTP)    | OTP 6 digit server-side (`scrypt` + `timingSafeEqual`), DB-backed rate limit, anti-enumeration. | Tingkatkan `hashGuardianPhone` dari SHA-256 prefiks statis ke **HMAC-SHA256 + server pepper/secret** & integrasi gateway SMS/WA resmi ber-DPA. |
| Penyimpanan Data & Mode Offline    | Neon PostgreSQL + Prisma (15 tabel) + `localStorage` sync queue terisolasi (`userId:posyanduId`) + peringatan perangkat bersama. | Audit retensi data & backup terenkripsi berkala sesuai UU PDP No. 27/2022.                        |
| Keamanan Web & CSV                 | HTTP Security Headers (`next.config.ts`), sanitasi CSV anti formula-injection, `/api/health`, tanpa kredensial hardcoded di `src/`. | Penetration test & pemantauan `npm audit` berkala (upgrade Prisma major saat didukung Better Auth). |
| `AI_LOG.md` & Version Control      | `AI_LOG.md` (§1–§9), `timeline-pengembangan.md` (`T-00`–`T-09`), `changelog-keputusan.md` (`ADR-001`–`ADR-009`), `LICENSE`. | PR review berkelanjutan & arsip bukti uji simulasi pengguna akhir.                                |

---

## 5. Checklist Sebelum Agent IDE Menyelesaikan Tugas Besar

1. Tidak ada data pribadi nyata, API key, atau secret di kode/log/prompt.
2. Kalkulator WHO tidak disebut AI dan tetap disertai disclaimer skrining awal.
3. Perubahan diuji minimal dengan lint/type-check/build, dan dicatat ringkas di `AI_LOG.md`.
4. Setiap penambahan _library_/aset baru dicek lisensinya.
