# KILA — Konteks Proyek & Bisnis

> Dokumen referensi ringkas untuk Agent IDE.  
> Nama proyek: **KILA (Kesehatan & Informasi Layanan Ibu & Anak)** — topik proyek: **Kader Kilat**.  
> Wilayah uji coba pertama: **Kota Cilegon** _(struktur data harus dirancang multi-Posyandu & tidak mengunci nama kota agar bisa direplikasi ke daerah lain)_.

---

## 1. Masalah Utama & Realitas Lapangan

KILA dibangun untuk menjawab masalah operasional Posyandu berikut:

- **Pencatatan berulang (_double-work_):** kader mencatat antropometri (BB, TB, LiLA, lingkar kepala) di buku KIA fisik saat penimbangan, lalu menyalin ulang ke buku register / Excel / rekap bulanan Puskesmas.
- **Format laporan tidak seragam:** pencatatan antar-Posyandu berbeda-beda, sedangkan laporan di tingkat Puskesmas sudah seragam.
- **Kurangnya transparansi jadwal & stok:** orang tua sering baru mengetahui jenis atau habisnya stok imunisasi/vitamin setelah tiba di Posyandu; stok dihitung per desa meski terkadang ada pengunjung lintas desa.
- **Akses riwayat anak bergantung pada buku fisik:** saat buku KIA tertinggal, terselip, atau rusak, orang tua kesulitan melihat grafik pertumbuhan dan riwayat imunisasi/alergi.

Realitas operasional yang memengaruhi desain fitur & UI:

- Antrean Posyandu diurutkan dari **usia anak paling kecil**, bukan urutan kedatangan.
- Alur pelaporan: **Posyandu → Kelurahan / Puskesmas → Dinas Kesehatan**.
- Catatan alergi dan riwayat kesehatan anak sering belum lengkap.
- Sebagian lokasi Posyandu menumpang di aula desa (keterbatasan tempat & koneksi internet tidak stabil).
- Satu anak memakai satu buku KIA lintas Posyandu.

---

## 2. Pengguna, Model Bisnis & Posisi Sistem

### Pemisahan Pengguna vs Pembayar

- **Pengguna akhir (gratis):**
  - **Kader Posyandu:** pencatatan cepat, kelola stok, kelola jadwal, ekspor rekap.
  - **Orang tua / masyarakat:** cek jadwal, stok imunisasi/vitamin, literasi, dan KMS Digital tanpa membuat akun.
  - **Bidan / tenaga kesehatan Puskesmas:** pemantauan lintas Posyandu, penandaan rujukan, dan rekap wilayah.
- **Target pembayar keberlanjutan (pascaproyek):**
  - **Pemkot / Dinkes (B2G):** langganan tahunan SaaS & biaya kustomisasi/integrasi laporan.
  - **Mitra industri / CSR:** pendanaan Posyandu binaan dengan akses **Dasbor Dampak Sosial (_Social ROI_)** berisi statistik agregat/anonim.
  - **Lisensi _white-label_:** replikasi sistem ke daerah lain.
- **Batasan fase saat ini:** belum ada biaya ke mitra dan tidak memakai infrastruktur berbayar (_free-tier_ selama pengembangan). Seluruh data pengujian adalah **data fiktif/simulasi** (belum terhubung ke mitra lapangan nyata; target validasi simulasi hingga 7 Januari 2027, status saat ini TKT 2 menuju TKT 3–4).

### Posisi terhadap Sistem Kemenkes

- KILA **tidak menggandakan** sistem nasional (**ASIK / SATUSEHAT**). Perannya adalah alat pencatatan cepat (_frontline_), transparansi publik, dan generator ekspor rekap yang kompatibel dengan format laporan Puskesmas.

---

## 3. Fitur Inti (MVP) & Aturan Domain

1. **Sekali Catat (_Single Point of Entry_):** form _Quick-Record_ satu layar (BB, TB, LiLA, lingkar kepala, imunisasi/vitamin) yang langsung memperbarui riwayat KMS dan rekap bulanan.
2. **Dukungan _Offline Draft_:** penyimpanan draf sementara secara lokal (`localStorage` / _cache_) saat koneksi internet terputus, lalu disinkronkan ketika kembali _online_.
3. **Kalkulator Status Gizi WHO:** perhitungan otomatis indikator **BB/U**, **TB/U**, dan **BB/TB** mengacu pada standar antropometri anak (**Permenkes No. 2 Tahun 2020**).
   - **Wajib di UI:** beri _disclaimer_ jelas bahwa hasil kalkulasi adalah **skrining awal**, bukan diagnosis medis final, dan keputusan klinis tetap di tangan tenaga kesehatan.
4. **KMS Digital Publik (Tanpa Login):**
   - Pencarian menggunakan **Nomor Telepon + Kode OTP 6 digit** _(keputusan terbaru: tidak memakai NIK/ID publik)_.
5. **Portal Publik Tanpa Instalasi:** web responsif ringan (_mobile-first_, tanpa wajib unduh dari Play Store) untuk jadwal, ketersediaan stok vaksin/vitamin, edukasi gizi 1000 HPK, dan informasi dampak agregat.
6. **Multi-Posyandu & RBAC:**
   - Kader hanya mengelola Posyandu pilihannya.
   - Administrator Puskesmas mengelola lintas Posyandu serta katalog master sistem (termasuk master jenis stok yang menjadi sumber _dropdown_ stok kader).
   - Admin Master : Admin untuk mengelola semua data yang ada di sistem, seperti User, Role, Puskesmas Terdaftar, dan lain lain.

---

## 4. Arsitektur, Rute & Desain Aktif (`kila-posyandu`)

- **Tech stack:** Next.js (App Router, `src/`), React, TypeScript, Tailwind CSS, `lucide-react`.
- **Standar UI & aksesibilitas:**
  - _Soft Blush Neumorphism_ lembut tanpa _glow_ putih menyilaukan (latar `#F6ECEF`, permukaan `#F9F0F3`).
  - Tipografi _modified Inter_ (`tabular-nums` untuk angka antropometri & statistik).
  - Target aksesibilitas **WCAG 2.1 Level AA** (kontras terbaca, tombol _stepper_ besar, ramah kader senior dan perangkat _entry-level_).

### Peta Rute

- **Publik (Navbar 8 menu):** `/` (Beranda), `/tentang`, `/cara-kerja`, `/cek-kms` (Phone + OTP & grafik WHO), `/jadwal`, `/literasi`, `/mitra` (agregat anonim & CSR), `/login` (tab Masuk/Daftar + dropdown pilih Posyandu).
- **Kader (muncul di Profile Dropdown setelah login):** `/kader/sekali-catat` (cari/filter balita, tambah balita baru dengan _consent_ UU PDP, _stepper_, pratinjau WHO, mode _offline_), `/kader/stok` (tambah stok lewat _dropdown_ dari master admin), `/kader/jadwal` (kalender & timeline), `/kader/rekap` (register anonim & ekspor CSV).
- **Administrator Puskesmas (CMS Sidebar, tanpa navbar publik):** `/admin` (monitoring lintas Posyandu, tandai rujukan, ekspor CSV), `/admin/posyandu`, `/admin/master-stok`, `/admin/literasi`, `/admin/cara-kerja`, `/admin/standar-who`.

---

## 5. Kepatuhan, Privasi, Keamanan & HKI

- **UU No. 27/2022 (UU PDP):** data kesehatan & data anak adalah data pribadi spesifik. Terapkan _privacy by design_, minimasi data, persetujuan eksplisit (_consent_) saat input balita baru, dan larangan menampilkan nama/status gizi anak di halaman publik.
- **UU No. 17/2023 (Kesehatan):** kerahasiaan data kesehatan.
- **UU ITE & regulasi PSE:** relevan jika sistem diluncurkan untuk publik.
- **Keamanan (OWASP Top 10):** jangan _hardcode_ API key/secret produksi; validasi & sanitasi input (anti-XSS/SQLi); tegakkan RBAC di sisi server saat backend aktif; gunakan _password hashing_.
- **Larangan data nyata ke AI:** dilarang memasukkan data pribadi orang nyata ke layanan/agent AI; gunakan data _dummy_.
- **HKI & lisensi:** program komputer tidak dipatenkan secara mandiri (UU No. 13/2016 Pasal 4 huruf d); perlindungan diarahkan ke **Hak Cipta Program Komputer** dan **Merek**. Setiap penambahan _library_, ikon, font, atau aset baru harus dicek lisensinya dan dicatat.
- **Verifikasi regulasi:** jika menulis teks rujukan hukum di UI/dokumentasi, cek pasal langsung dari sumber resmi (`peraturan.bpk.go.id` / JDIH), bukan dari ringkasan AI.

---

## 6. Aturan Kerja untuk Agent IDE

- **Kerja bertahap:** ubah 1 fitur atau 1 komponen kecil per tugas; jaga struktur folder rapi dan konsisten agar mudah dipahami seluruh tim.
- **Catat di `AI_LOG.md`:** setiap perubahan signifikan dengan bantuan AI wajib mencatat tanggal, alat, ringkasan prompt, hasil yang dipakai, dan bagian yang disesuaikan manual.
- **Git & dokumentasi:** kerjakan di _branch_ fitur (jangan _push_ langsung ke `main`), buat pesan _commit_ yang jelas, perbarui `README.md` (cara jalan, fitur, arsitektur, keterbatasan), dan siapkan skenario uji manual untuk alur inti.
