# Keputusan desain

Ringkasan keputusan yang membentuk aplikasi ini.

## Alur dan peran
- Alur persetujuan: Staf (SPV) → Manager → Direktur. SOP buatan Manager langsung ke Direktur.
- Admin hanya mengelola sistem dan membaca semua SOP; admin tidak membuat maupun mengesahkan SOP.
- Pemeriksa atau pengesah yang akunnya dinonaktifkan digantikan otomatis hanya oleh akun berjabatan sama (satu kandidat). Bila tidak ada atau lebih dari satu, SOP menunggu.

## Akun dan keamanan
- Akun hanya dibuat admin. Kata sandi hanya diatur admin (tidak ada ganti kata sandi mandiri).
- Hak akses ditegakkan di server, bukan di browser. Perubahan status persetujuan hanya lewat `POST /api/approval`.
- Tanda tangan digambar langsung di aplikasi dan wajib sebelum memeriksa atau mengesahkan.

## Dokumen
- Export hanya lewat PDF (cetak dari browser). Export Word tidak dibuat.
- QR Code verifikasi, watermark berdasarkan peran pencetak, serta KPI/sanksi/backup di isi SOP ditunda.

## Yang belum diputuskan atau belum dikerjakan
- Pemecahan data workspace per dokumen (sekarang satu baris JSON dengan satu nomor revisi).
- Kalibrasi ambang kemiripan deteksi tumpang tindih dengan data nyata.
- Uji dengan pengguna nyata (lihat `uji-pengguna.md`).
