<p align="center"><img src="public/logo.svg" alt="Logo Sopafe" width="88"></p>

# Sopafe

**SOP • FLOW • EDITOR**

Aplikasi web untuk menyusun SOP langkah demi langkah. Dari satu data SOP, aplikasi menghasilkan flowchart swimlane otomatis dan dokumen A4 siap cetak/PDF, lengkap dengan alur persetujuan bertingkat.

**[Live Demo](https://sopafe.vercel.app)** · Next.js (App Router) · TypeScript · Tailwind · Zustand · Zod · Postgres (Neon) · Vitest · Playwright

<p align="center">
  <img src="docs/img/web-sampul.jpg" alt="Pratinjau Sopafe Editor" width="100%">
</p>

## Fitur
- **Editor & Flowchart Otomatis:** Tulis langkah kerja lengkap dengan pelaksana, keputusan Ya/Tidak, dan waktu per langkah; flowchart swimlane ikut berubah otomatis dan bisa diunduh sebagai PNG berwarna.
- **Ekspor Dokumen A4 / PDF:** Menghasilkan dokumen A4 lengkap dengan kop, identitas, uraian prosedur, diagram alir, dan lembar pengesahan yang siap dicetak dari browser.
- **Persetujuan Bertingkat & Audit:** Mendukung peran Staf (SPV) → Manager → Direktur (serta admin untuk kelola sistem/baca), lengkap dengan tanda tangan digambar, versi terbit, dan riwayat audit.
- **Kolaborasi & Kendali Akses:** Berbagi akses (lihat/sunting), komentar per dokumen atau per langkah yang bisa dibalas, pemeriksa kelengkapan, penomoran SOP otomatis, dan template sektor.
- **Validasi Hak Akses di Server:** Pemeriksaan hak akses dilakukan di sisi server (`src/server/workspaceAccess.ts`, `lifecycle.ts`, `approval.ts`), bukan di browser.
- **Responsif di HP & Tablet:** Di layar di bawah 1024px, draf disunting lewat editor khusus HP; SOP lain terbuka dalam mode baca dengan komentar dan tombol setuju/tolak.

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

Catatan: Vercel membatasi ukuran request/response fungsi 4,5 MB, sementara seluruh workspace dikirim sekali simpan (lihat Batasan).

## Pemeriksaan
```bash
npm run check        # typecheck + lint + tes unit
npm run build
npm run e2e          # Playwright, butuh database + Chromium (atau CHROMIUM_PATH)
```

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

## Batasan yang diketahui & catatan keputusan
- Kata sandi hanya diatur oleh admin (buat akun dan atur ulang). Tidak ada fitur ganti kata sandi mandiri sesuai keputusan desain proyek.
- Seluruh data workspace disimpan sebagai satu baris JSON dengan satu nomor revisi; belum diuji untuk banyak pengguna bersamaan.
- Di Vercel, penyimpanan akan gagal bila seluruh workspace melewati 4,5 MB.
- Ambang kemiripan deteksi tumpang tindih belum dikalibrasi dengan data nyata.
- Belum ada hasil uji dengan pengguna nyata.

## Disclaimer
Proyek ini adalah proyek pribadi / portofolio. Kode dan dokumentasinya dikembangkan dengan bantuan alat AI (Claude), sementara kebutuhan sistem, arsitektur, keputusan desain, dan pengujian ditentukan oleh pemilik repositori. Mungkin masih ada bug; jangan dipakai untuk data penting tanpa ditinjau dan diuji lebih dulu.

## Lisensi
MIT, lihat `LICENSE`.
