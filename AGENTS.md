<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

---

# KILA Posyandu — Project Instructions

## 1. Accountability & Clarification Protocol (Wajib)

Sebelum mengedit kode, menambah dependency, mengubah skema data, atau membuat arsitektur baru:

1. **Berikan 2–3 opsi pendekatan singkat (Opsi A / B / C)** beserta _trade-off_-nya ketika instruksi masih ambigu, memiliki beberapa solusi wajar, atau berdampak ke banyak file.
2. **Konfirmasi ruang lingkup (_scope_):** sebutkan file yang akan dibuat/diubah dan tunggu persetujuan user sebelum mengeksekusi perubahan besar.
3. **Kerja bertahap:** selesaikan satu fitur atau satu komponen kecil per tugas agar mudah dipahami, ditinjau, dan dijelaskan oleh seluruh anggota tim.
4. **Laporan penutup singkat:** setelah selesai, jelaskan apa yang berubah, hasil verifikasi yang dijalankan, langkah uji manual, serta risiko/catatan yang masih perlu dicek manusia.

## 2. Source of Truth & Konteks Proyek

- **Konteks bisnis & fitur:** baca `docs/context/proposal-kila.md` sebelum merancang halaman, copywriting, alur bisnis, atau struktur data.
- **Pengaman etika, privasi & keamanan:** baca `docs/context/audit-etika-AI.md` sebelum menyentuh kalkulator WHO, formulir data anak, OTP, autentikasi, ekspor CSV, CMS admin, atau konten literasi.
- **Dokumentasi Next.js:** ikuti aturan pada blok `nextjs-agent-rules` di atas—cek `node_modules/next/dist/docs/` sebelum menulis API/konvensi spesifik Next.js.

## 3. Aturan Domain, Desain & Kejujuran Status

- **Arsitektur multi-Posyandu:** Kota Cilegon adalah lokasi uji coba awal. Hindari mengunci struktur data atau logika hanya untuk satu RW atau satu kota. Jangan menggandakan sistem Kemenkes (ASIK / SATUSEHAT).
- **Kalkulator WHO bukan AI:** kalkulasi `BB/U`, `TB/U`, dan `BB/TB` di `src/lib/whoCalculator.ts` adalah algoritma deterministik—dilarang menyebutnya sebagai AI/ML di UI, komentar, maupun dokumentasi. Wajib tampilkan disclaimer bahwa hasil adalah **indikasi skrining awal** mengacu pada Permenkes No. 2 Tahun 2020 / standar WHO (bukan diagnosis klinis final).
- **KMS Digital publik:** pencarian wajib menggunakan **Nomor Telepon + Kode OTP 6 digit** (bukan NIK/ID publik). Identitas anak di tampilan publik wajib disamarkan (_masked_).
- **Peta navigasi & RBAC:**
  - Publik (navbar 8 menu): `/`, `/tentang`, `/cara-kerja`, `/cek-kms`, `/jadwal`, `/literasi`, `/mitra`, `/login` (dengan dropdown pilih Posyandu).
  - Kader (muncul di Profile Dropdown setelah login): `/kader/sekali-catat`, `/kader/stok` (tambah stok lewat dropdown dari Master Katalog Admin), `/kader/jadwal` (kalender & timeline), `/kader/rekap`.
  - Administrator Puskesmas (layout sidebar CMS tanpa navbar publik): `/admin`, `/admin/posyandu`, `/admin/master-stok`, `/admin/literasi`, `/admin/cara-kerja`, `/admin/standar-who`.
  - Admin Master (layout sidebar CMS tanpa navbar publik): `/admin/setting/` (Global Settings).
- **Design system:** pertahankan gaya **Soft Blush Neumorphism** lembut tanpa glow putih menyilaukan (latar `#F6ECEF`, permukaan `#F9F0F3`), tipografi modified `Inter` (`tabular-nums` untuk angka antropometri & statistik), _mobile-first_, ringan untuk perangkat _entry-level_, dan target kontras/keterbacaan **WCAG 2.1 Level AA**.

## 4. Privasi, Keamanan & Lisensi

- **Dilarang memakai data nyata:** jangan pernah meminta, memproses, atau menyimpan data pribadi/kesehatan nyata, dump database asli, API key, token, atau secret produksi di kode, prompt, maupun log (UU No. 27/2022 / UU PDP).
- **Standar keamanan dasar:** validasi & sanitasi input; lindungi ekspor CSV dari _formula injection_ (nilai berawalan `=`, `+`, `-`, `@`); beri peringatan perangkat bersama untuk draf `localStorage`; saat backend aktif, wajib gunakan autentikasi server, _password hashing_, otorisasi RBAC di server/middleware, serta _expiry_ + _rate limiting_ OTP.
- **Lisensi & regulasi:** cek lisensi setiap dependency, ikon, font, atau aset baru sebelum dipasang dan catat sumbernya bila butuh atribusi. Jika mengutip bunyi/nomor pasal hukum di UI atau dokumentasi, verifikasi dari naskah resmi (`peraturan.bpk.go.id` / JDIH)—jangan hanya mengandalkan ringkasan AI.

## 5. Git, Verifikasi & Dokumentasi

- **Branch workflow:** jangan commit atau push langsung ke `main`. Kerjakan di branch fitur (mis. `feat/...`, `fix/...`) dengan pesan commit yang jelas dan ajukan lewat Pull Request.
- **Verifikasi sebelum selesai:** jalankan pemeriksaan yang relevan sesuai perubahan, minimal `npm run lint`, `npx tsc --noEmit`, dan `npm run build` untuk perubahan kode fungsional.
- **`AI_LOG.md` (wajib):** setelah menyelesaikan tugas bermakna yang dibantu AI, tambahkan entri baru berisi tanggal, alat/model AI, ringkasan prompt, file yang diubah, dan status verifikasi manusia.
- **`README.md`:** perbarui jika ada perubahan cara menjalankan proyek, struktur folder, fitur, atau keterbatasan yang diketahui.
- **`docs/context/timeline-pengembangan.md` (wajib):** setiap selesai mengimplementasikan fitur, migrasi DB, endpoint API, perbaikan bug, atau pengujian bermakna, tambahkan baris baru secara kronologis (ID berurutan, tanggal aktual, branch/commit bila tersedia, penjelasan, file berubah/baru, hasil/dampak, bukti verifikasi aktual tanpa dikarang, PIC & ref. `AI_LOG.md`, aspek audit, dan status).

## 6. Available Skills (`.agents/skills/`)

- Periksa apakah folder `.agents/skills/` memiliki file `SKILL.md` yang relevan sebelum memulai tugas khusus (mis. audit UI, pembuatan ikon SVG, atau review aksesibilitas).
- Jangan mengasumsikan sebuah skill eksternal sudah terpasang jika belum ada di `.agents/skills/`, dan periksa isi skrip/instruksi skill pihak ketiga sebelum dipakai.
