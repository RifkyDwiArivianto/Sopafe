<p align="center"><img src="public/logo.svg" alt="Logo Sopafe" width="88"></p>

# Sopafe

**SOP • FLOW • EDITOR**

Aplikasi web untuk menyusun SOP langkah demi langkah. Dari satu data SOP, aplikasi menghasilkan flowchart swimlane dan dokumen A4 siap cetak/PDF, lengkap dengan alur persetujuan bertingkat.

Next.js (App Router) · TypeScript · Tailwind · Zustand · Zod · Postgres (Neon) · Vitest · Playwright

## Fitur
- Editor langkah dengan pelaksana, keputusan Ya/Tidak, dan waktu per langkah; flowchart swimlane ikut berubah saat langkah diubah.
- Dokumen A4 dengan kop, daftar isi langkah, dan lembar pengesahan; **export lewat PDF** (cetak dari browser).
- Login dan akun di database. Peran: Staf (SPV) → Manager → Direktur; admin hanya mengelola sistem dan membaca.
- Persetujuan bertingkat dengan tanda tangan digambar, versi terbit, dan riwayat audit.
- Berbagi akses (lihat/sunting), pemeriksa kelengkapan, penomoran SOP otomatis, dan template sektor.
- Hak akses diperiksa di server (`src/server/workspaceAccess.ts`, `lifecycle.ts`, `approval.ts`), bukan di browser.
- Komentar per dokumen atau per langkah, bisa dibalas.
- Flowchart bisa diunduh sebagai PNG berwarna.
- Di layar di bawah 1024px (HP dan tablet potret): draf disunting lewat editor khusus HP; SOP lain terbuka dalam mode baca dengan komentar dan setuju/tolak.
- Kata sandi hanya diatur oleh admin (buat akun dan atur ulang). Tidak ada ganti kata sandi mandiri, sesuai keputusan proyek.

## Menjalankan secara lokal
Butuh Node.js 20+ dan database Postgres (Neon atau lokal).

1. Siapkan database kosong.
2. Salin `.env.example` menjadi `.env.local`, isi `DATABASE_URL` dan `SESSION_SECRET` (min. 32 karakter acak).
3. `npm install`
4. `npm run admin:buat` (membuat admin; tabel dibuat otomatis)
5. `npm run dev` lalu buka http://localhost:3000

Data contoh: `node scripts/seed-demo.mjs` membuat akun dan SOP demo. Skrip ini memakai kata sandi yang tertulis di repositori, jadi **hanya untuk database demo/uji** dan menolak berjalan saat `NODE_ENV=production` kecuali `ALLOW_DEMO_SEED=1`.

## Deploy ke Vercel + Neon
1. Neon: buat project (region Singapore), buka **Connect**, aktifkan *Connection pooling*, salin connection string. Ganti `sslmode=require` menjadi `sslmode=verify-full`.
2. Di komputer, isi `.env.local` dengan string itu lalu jalankan `npm install` dan `npm run admin:buat` (membuat tabel dan akun admin).
3. Vercel: **Add New > Project**, pilih repo ini. Isi Environment Variables `DATABASE_URL` dan `SESSION_SECRET`, lalu **Deploy**.
4. Region fungsi diatur ke `sin1` di `vercel.json`; samakan dengan region Neon.

Untuk demo publik: tambahkan Environment Variable `NEXT_PUBLIC_DEMO=1` (perlu deploy ulang) dan isi database demo dengan `node scripts/seed-demo.mjs`. Jangan pakai database berisi data asli.

Reset otomatis data demo: selain `NEXT_PUBLIC_DEMO=1`, tambahkan Environment Variable `CRON_SECRET` (teks acak minimal 16 karakter) lalu deploy ulang. `vercel.json` menjalankan `/api/demo/reset` tiap hari pukul 17.00 UTC (00.00–00.59 WIB). **Seluruh isi workspace diganti data contoh**, termasuk SOP buatan pengunjung. Paket Hobby hanya mengizinkan jadwal harian; untuk lebih sering, panggil alamat yang sama dari penjadwal luar dengan header `Authorization: Bearer <CRON_SECRET>`.

Catatan: Vercel membatasi ukuran request/response fungsi 4,5 MB, sementara seluruh workspace dikirim sekali simpan (lihat Batasan).

## Pemeriksaan
    npm run check        # typecheck + lint + tes unit
    npm run build
    npm run e2e          # Playwright, butuh database + Chromium (atau CHROMIUM_PATH)

CI GitHub (`.github/workflows/ci.yml`) menjalankan typecheck, lint, tes unit, dan build pada tiap push.

## Struktur
- `src/domain` — logika murni tanpa React (skema Zod, operasi, tata letak flowchart, paginasi, validasi, audit)
- `src/server` — autentikasi, hak akses, siklus hidup dokumen, persetujuan, alih kepemilikan
- `src/store` — Zustand + undo/redo, sinkronisasi ke server
- `src/features` — editor, flowchart, pratinjau A4, persetujuan, beranda, login
- `src/templates` — template sektor (JSON)
- `database`, `scripts`, `e2e` — skema, utilitas, dan tes e2e

## Dokumen proyek
- `docs/keputusan.md` — ringkasan keputusan desain
- `docs/uji-pengguna.md` — skrip uji dengan pengguna nyata
- `docs/SPEC.md` — perilaku aplikasi saat ini (peran, status, batasan per perangkat)

## Batasan yang diketahui
- Seluruh data workspace disimpan sebagai satu baris JSON dengan satu nomor revisi; belum diuji untuk banyak pengguna bersamaan.
- Di Vercel, penyimpanan akan gagal bila seluruh workspace melewati 4,5 MB.
- Ambang kemiripan deteksi tumpang tindih belum dikalibrasi dengan data nyata.
- Belum ada hasil uji dengan pengguna nyata.

## Disclaimer
Proyek ini dibuat untuk tujuan belajar. Kode dan dokumentasinya dikembangkan dengan bantuan alat AI (Claude). Kebutuhan, keputusan desain, dan pengujian ditentukan oleh pemilik repositori. Mungkin masih ada bug; jangan dipakai untuk data penting tanpa ditinjau dan diuji lebih dulu.

## Lisensi
MIT, lihat `LICENSE`.
