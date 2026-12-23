# Uji integrasi API

Menjalankan alur nyata (login, Keluar, persetujuan, penomoran, kelola akun) terhadap Postgres dan server Next sungguhan.
Tidak ikut `npm test`; jalankan hanya pada database **uji** (tes ini mengubah data, mis. menonaktifkan akun demo).

1. Database Postgres kosong; `DATABASE_URL` dan `SESSION_SECRET` diisi di `.env.local` dan di-export ke terminal (skrip dan tes membacanya dari environment).
2. `node scripts/seed-demo.mjs`
3. Satu akun admin uji: email `admin@uji.id`, kata sandi `AdminUji-2026-xyz!!` (hash scrypt seperti `scripts/bootstrap-admin.mjs`; `is_admin = TRUE`, `role = 'kepala-divisi'`).
4. `npm run build && npx next start -p 3100`
5. `npm run test:integration` (alamat lain: `ITEST_BASE_URL=http://localhost:PORT`)
