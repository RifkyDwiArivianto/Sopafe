# Dokumentasi Mekanisme Sopafe

Diperbarui dari kode repositori saat ini. 307 tes unit lulus saat dijalankan dengan `npm run check`.

Tanda **⚠** = perilaku kode berbeda dari teks aplikasi atau dari dugaan yang wajar (diringkas di bagian 8).

**Daftar isi:** [1. Peran](#1-peran--hak-akses) · [2. Siklus hidup](#2-siklus-hidup--status) · [3. Versi](#3-versi--revisi) · [4. Validasi](#4-validasi--kelengkapan) · [5. Desktop vs HP](#5-desktop-vs-hp) · [6. PDF](#6-pdf--distribusi) · [7. Mekanisme lain](#7-mekanisme-lain) · [8. Catatan ⚠](#8-catatan-) · [9. Alur logika](#9-alur-logika)

---

## 1. Peran & Hak Akses

### 1.1 Jabatan akun

| Jabatan | Id di kode | Buat SOP | Peran di alur | Unit |
|---|---|---|---|---|
| SPV | `staf` | Ya | Penyusun | Satu departemen |
| Manager | `kepala-bagian` | Ya | Penyusun atau pemeriksa | Satu departemen |
| Direktur | `kepala-divisi` | Tidak | Pengesah, pencabut | Lintas departemen |
| Admin | `is_admin` | Tidak | Kelola sistem | Lintas departemen |

Departemen bawaan: Kesekretariatan (SEK), Keuangan (KEU), Pelayanan Publik (PLY), SDM (SDM).

### 1.2 Peran per dokumen

| Peran | Didapat dari | Hak |
|---|---|---|
| **Pemilik** | Pembuat SOP, atau hasil alih kepemilikan | Sunting (saat Draf), ajukan, tarik, mulai/batalkan revisi, bagikan |
| **Editor** ("Dapat menyunting") | Dibagikan pemilik | Sunting isi saat Draf, impor JSON. Tidak bisa ajukan, tarik, revisi, atau bagikan |
| **Pembaca** ("Dapat melihat") | Dibagikan, atau otomatis sebagai pemeriksa/pengesah | Baca, cetak, komentar. Pemeriksa/pengesah juga memutuskan |

- Akses dihitung dari id akun, bukan nama.
- Tombol **Ajukan** memakai penyusun tercatat (`approval.owner`), bukan sekadar status Pemilik.
- Akun selain penyusun (mis. Editor) tidak melihat tombol Ajukan; sebagai gantinya tampil nama penyusun yang bisa mengajukan dan jumlah syarat wajib yang masih kurang.
- Editor HP (< 1024px): Identitas menampilkan Nomor/Versi/Revisi dalam satu pelat baca-saja dan dua tanggal wajib berdampingan; di Dasar SOP hanya Tujuan dan Ruang lingkup yang terbuka, bagian lain dilipat dengan cuplikan isi. Desktop tidak berubah.

### 1.3 Akses otomatis (tanpa dibagikan)

| Akun | Yang bisa dibaca |
|---|---|
| Admin | Semua SOP, semua draf dan versi (hanya baca) |
| Manager | Semua SOP departemennya, termasuk draf (hanya baca). Tidak bisa dicabut lewat Bagikan |
| SPV departemen sama | Hanya SOP yang pernah terbit atau dicabut; tanpa draf |
| Direktur | Hanya SOP yang pernah terbit atau dicabut, atau yang dibagikan/ditugaskan kepadanya |
| Departemen lain | Tidak ada, kecuali dibagikan |

### 1.4 Saat SOP sedang direvisi

**a. Revisi masih Draf** (ada versi Berlaku dan draf aktif berstatus Draf)

| Akun | Yang terlihat |
|---|---|
| Pemilik, Editor | Draf revisi, plus "Berlaku vX · Lihat / cetak" |
| Admin | Draf revisi (hanya baca) |
| Manager, SPV sedepartemen, Direktur, semua yang berizin lihat | **Hanya versi Berlaku** |
| Departemen lain tanpa izin | Tidak ada |

**b. Revisi sudah diajukan** (Menunggu pemeriksaan/pengesahan)

| Akun | Yang terlihat |
|---|---|
| Pemilik, Editor | Revisi (terkunci) |
| Pemeriksa, pengesah, semua yang berizin lihat | Revisi yang sedang diproses |
| Manager sedepartemen, Admin | Revisi yang sedang diproses |
| SPV sedepartemen tanpa izin | Hanya versi Berlaku |

⚠ Izin lihat dari siklus sebelumnya tetap ada. Jadi Direktur yang pernah mengesahkan bisa membaca revisi **sebelum** pemeriksa menyetujui.

### 1.5 Saat SOP sudah dicabut

- Pembaca tingkat departemen dan Direktur melihat versi berlabel **Dicabut**.
- Status "Dicabut" tampil di bawah judul (lihat 2.1a); alasan pencabutan ada di tab Pengesahan, dan di mode baca HP.
- Versi lama tetap bisa dilihat dan dicetak.
- Pemilik, Editor, dan yang dibagikan melihat dokumen berstatus Dicabut, terkunci.

### 1.6 Yang ikut terbuka bagi semua yang punya akses

Komentar, Log Aktivitas (termasuk alasan penolakan), dan daftar versi lama. Yang disembunyikan dari pembaca tingkat departemen hanya **draf**.

### 1.7 Admin

| Bisa | Tidak bisa |
|---|---|
| Buat akun, ubah jabatan, atur ulang kata sandi, nonaktifkan akun non-admin | Buat atau hapus SOP, menyunting SOP |
| Alihkan SOP milik akun nonaktif | Memeriksa atau mengesahkan |
| Baca semua SOP, komentar, cetak | Menerima izin Bagikan (tidak muncul di daftar) |

⚠ **Admin bisa mencabut SOP** (sudah diuji). Akun admin dari `bootstrap-admin.mjs` berperan `kepala-divisi`, dan aturan pencabutan hanya memeriksa peran itu.

### 1.8 Bagikan (hanya Pemilik)

- Peran yang bisa diberikan: Dapat menyunting atau Dapat melihat.
- Direktur hanya bisa "Dapat melihat". Admin tidak bisa dipilih.
- Pencarian menampilkan maksimal 6 akun.
- Izin orang yang sedang ditunggu keputusannya tidak bisa dicabut.
- Ada tombol **Salin tautan** (tautan tidak memberi akses).
- Manager sedepartemen tampil sebagai akses "Otomatis".
- Bisa dipakai di status apa pun.

---

## 2. Siklus Hidup & Status

### 2.1 Alur

```
SPV:     Draf → Menunggu pemeriksaan → Menunggu pengesahan → Berlaku → Dicabut
Manager: Draf ────────────────────────→ Menunggu pengesahan → Berlaku → Dicabut
Tolak / Tarik kembali: → Draf
```

| Label UI | Nilai kode | Cap di dokumen cetak |
|---|---|---|
| Draf | `draft` | DRAF |
| Menunggu pemeriksaan | `review` | DITINJAU |
| Menunggu pengesahan | `approved` | DISETUJUI ⚠ |
| Berlaku | `published` | TERKENDALI / BERLAKU |
| Dicabut | `obsolete` | TIDAK BERLAKU |

**"Digantikan" bukan status tersendiri.** Versi lama yang tergantikan diberi nilai `obsolete`, sama dengan Dicabut.

### 2.1a Tempat status tampil (layar ≥ 1024px)

- Di bawah judul: titik warna dan teks status. Kuning = menunggu, hijau = Berlaku, merah = Dicabut.
- Saat menunggu keputusan, nama yang ditunggu ikut tertulis ("menunggu Anda" bila giliran sendiri).
- Di editor, klik status membuka tab Pengesahan.
- Draf tidak memakai baris status; cukup tombol versi "Draf X".
- Tidak ada banner status dan tidak ada label status di judul halaman Identitas maupun Pengesahan.
- Tombol versi di bilah atas hanya berisi "Draf X", "Versi X", atau "Melihat · vX".

### 2.1b Mode baca (layar ≥ 1024px)

Berlaku untuk siapa pun yang tidak boleh menyunting: SOP sedang diajukan, Berlaku, Dicabut, atau akunnya hanya punya akses lihat. Yang boleh menyunting draf tetap mendapat editor.

- Sidebar: tab Struktur berisi **Dokumen** dan **Flowchart**; tab Audit dan Komen tetap ada.
- Kartu **Pengesahan** di kanan: penyusun, pemeriksa, pengesah beserta statusnya; tombol Tolak/Setuju, Tarik kembali pengajuan, atau + Mulai revisi sesuai hak akun.
- Menolak wajib beralasan; catatan saat menyetujui opsional.
- **Riwayat keputusan**: semua pengajuan, persetujuan, penolakan, dan pencabutan beserta catatan atau alasannya. Riwayat lama tidak hilang saat SOP diajukan ulang. Yang tampil langsung dua entri terbaru; sisanya lewat **Lihat semua**. Di HP tersedia di bagian atas mode baca.
- Cetak langsung berjalan tanpa pertanyaan kelengkapan.

### 2.2 Aksi per status

| Status | Aksi yang diizinkan | Pelaku |
|---|---|---|
| Draf | Sunting, impor, pilih pemeriksa/pengesah | Pemilik, Editor |
| Draf | Ajukan | Penyusun |
| Draf (revisi) | Batalkan revisi | Pemilik |
| Menunggu pemeriksaan | Setuju dan teruskan / Tolak | Pemeriksa yang ditunjuk |
| Menunggu pemeriksaan | Tarik kembali | Penyusun |
| Menunggu pengesahan | Setuju dan terbitkan / Tolak | Pengesah yang ditunjuk |
| Menunggu pengesahan | Tarik kembali | Penyusun |
| Berlaku | + Mulai revisi | Pemilik |
| Berlaku | Cabut SOP | Direktur (dan admin, ⚠) |
| Dicabut | Lihat, cetak, komentar, ekspor | Sesuai akses |
| Semua | Lihat, cetak, komentar, bagikan (Pemilik) | Sesuai akses |

### 2.3 Akibat tiap aksi

| Aksi | Akibat |
|---|---|
| **Ajukan** | Isi terkunci; waktu dan tanda tangan penyusun dicap; penolakan lama dihapus; penerima tahap pertama otomatis diberi izin lihat |
| **Setuju (pemeriksa)** | Cap pemeriksa + tanda tangan + catatan; pengesah diberi izin lihat |
| **Setuju (pengesah)** | Status Berlaku; baris Riwayat Revisi dibuat; snapshot versi "Terbit" disimpan; versi lain jadi `obsolete` |
| **Tolak** | Kembali ke Draf; semua cap dihapus; alasan disimpan dan tampil ke penyusun |
| **Tarik kembali** | Kembali ke Draf; cap dan waktu pengajuan dihapus; izin lihat tidak dicabut |
| **Cabut** | Versi Berlaku jadi `obsolete`, label "Dicabut", alasan disimpan |

### 2.4 Pemilihan pemeriksa dan pengesah

- Pemeriksa: Manager departemen yang sama, bukan penyusun.
- Pengesah: Direktur non-admin, bukan penyusun.
- Bila kandidat hanya satu, terisi otomatis (saat SOP dibuat atau saat tab Pengesahan dibuka). Bila lebih dari satu, pilih manual.
- Draf revisi baru belum berisi pemeriksa/pengesah sampai tab Pengesahan dibuka atau dipilih manual.

### 2.5 Pengaman di server

- Status dan cap hanya berubah lewat `POST /api/approval`.
- Isi SOP terkunci selama diproses; riwayat terbit tidak bisa diubah.
- Draf dengan cap palsu ditolak (403).
- Bila pengajuan berubah sejak dibuka, keputusan ditolak (409).

---

## 3. Versi & Revisi

### 3.1 Aturan nomor

| Hal | Aturan |
|---|---|
| Format | `mayor.minor`; versi awal **1.0** |
| Minor | 1.0 → 1.1 (1.9 → 1.10) |
| Major | 1.0 → 2.0 |
| Perbandingan | Sebagai angka: 1.10 lebih baru dari 1.9 |
| Syarat | Harus lebih tinggi dari versi tertinggi yang ada |
| Nomor SOP | Tetap di semua versi |

### 3.2 Mulai revisi

- Hanya dari status Berlaku, lewat tab Pengesahan.
- Isian: jenis (minor/major), **uraian perubahan (wajib)**, bagian yang diubah (opsional).
- Membuat draf baru; versi Berlaku tidak berubah.
- `Tanggal revisi` terisi hari itu; cap lama tidak dibawa.
- ⚠ Tombol "+ Mulai revisi" tampil juga bagi yang bukan pemilik; aksinya ditolak dengan pesan.
- SOP Dicabut tidak bisa direvisi.

### 3.3 Batalkan revisi

- Hanya Pemilik, hanya saat revisi berstatus Draf.
- Konfirmasi dua klik ("Ya, buang draf revisi").
- Draf dibuang, SOP kembali ke versi Berlaku.
- Tercatat di Log Aktivitas sebagai `draft-deleted` ("Revisi vX dibatalkan").
- Bila revisi sedang diproses, tarik atau tolak dulu.

### 3.4 Lihat / cetak versi

- Tombol versi di bilah atas → "Berlaku vX" atau daftar "Versi sebelumnya". Versi yang sedang tampil ditandai.
- Memilih "Berlaku vX" saat tidak ada draf revisi kembali ke dokumen biasa, bukan salinan hanya baca.
- Versi lain (termasuk versi Berlaku saat ada draf revisi) tampil hanya baca di tab Pratinjau, dengan strip penuh di bawah bilah atas dan tombol "Kembali ke dokumen". Tombol versi bertuliskan "Melihat · vX".
- Cetak versi ini tidak meminta konfirmasi kelengkapan.
- ⚠ Log cetak dan panel Kelengkapan/Tampilan tetap mengacu ke dokumen yang sedang dibuka, bukan versi yang dilihat.
- "Draf lama" (sisa data lama) bisa dipilih saat Draf, dan dihapus oleh Pemilik.

### 3.5 ⚠ Cabut saat ada draf revisi (sudah diuji)

- Versi Berlaku jadi Dicabut, tetapi **draf revisi tetap ada**.
- Draf itu masih bisa diajukan dan disahkan, sehingga SOP **Berlaku lagi** dengan versi baru.
- "Batalkan revisi" tidak bisa dipakai lagi pada draf tersebut.

### 3.6 Riwayat Revisi vs Log Aktivitas

| | Riwayat Revisi | Log Aktivitas |
|---|---|---|
| Lokasi | Tab Pengesahan | Sidebar "Audit"; tombol "Aktivitas (n)" per orang |
| Isi | Versi, tanggal, uraian, bagian, penyusun, pengesah | Kejadian, pelaku, waktu, catatan |
| Ditambah saat | Versi disahkan | Setiap aksi |
| Tercetak di PDF | **Ya** | **Tidak** |
| Sifat | Mengikuti versi dokumen | Hanya bertambah |

**Kejadian yang dicatat:** SOP dibuat, nomor diberikan, isian diubah, diajukan, disetujui, ditolak, ditarik, diterbitkan, dicabut, versi dibuat, versi dipulihkan, draf dibuat, draf dihapus, dibagikan, izin diubah, izin dicabut, dicetak, diekspor, diimpor, kepemilikan dialihkan, pemeriksa/pengesah diganti.

- Perubahan isian dicatat setelah berhenti mengetik 4 detik.
- Entri identik berurutan digabung di tampilan, mis. "(3×)".
- Komentar dan pengelolaan akun tidak dicatat di sini.

---

## 4. Validasi & Kelengkapan

### 4.1 Field wajib (identitas dan dasar)

Nama instansi/usaha · Unit kerja · Judul SOP · Nomor SOP (otomatis) · Tanggal efektif · Tanggal tinjau ulang · Tujuan · Ruang lingkup

- Tanggal tinjau ulang otomatis = efektif + 1 tahun bila masih kosong.

### 4.2 Error (menghalangi pengajuan)

| Kelompok | Kondisi |
|---|---|
| Alur | Tidak ada Mulai; Mulai lebih dari satu; tidak ada Selesai |
| Langkah | Uraian kosong; pelaksana tanpa nama |
| Waktu | Kosong pada Proses atau Keputusan |
| Keputusan | Cabang < 2; cabang tanpa label; cabang tanpa tujuan |
| Sambungan | Tidak punya langkah berikutnya; tidak ada jalur ke Selesai |
| Pengesahan | Pemeriksa belum dipilih (bila perlu); pengesah belum dipilih; orangnya sama |
| Revisi | Uraian perubahan kosong (versi selain 1.0) |
| Identitas | Field wajib 4.1 kosong |

### 4.3 Peringatan (tidak menghalangi)

- Langkah tidak bisa dicapai dari Mulai.
- Belum ada titik kontrol.
- Pencatatan kosong.
- Daftar distribusi kosong.
- Dasar hukum kosong.
- Urutan tanggal salah: pembuatan ≤ revisi ≤ efektif < tinjau ulang.

### 4.4 Syarat tombol

| Aksi | Syarat |
|---|---|
| **Ajukan** | Status Draf, akun = penyusun, 0 error, punya tanda tangan, pemeriksa/pengesah valid |
| Ajukan (cek server) | Ditambah: pemeriksa tidak punya izin menyunting SOP itu |
| **Setuju** | Ditunjuk pada tahap itu, bukan penyusun, bukan admin, punya tanda tangan |
| **Tolak** | **Alasan wajib**; tanda tangan tidak perlu |
| **Cabut** | Ada versi Berlaku, peran Direktur, **alasan wajib**; tanda tangan tidak perlu |
| **Buat revisi** | Uraian wajib, pemilik |
| **Cetak** | Selalu bisa; bila ada temuan muncul "Cetak tetap / Perbaiki dulu" |

- Catatan persetujuan bersifat opsional.
- Alasan dipotong maksimal 2.000 karakter di server.

### 4.5 Penunjuk kelengkapan di layar

- Sidebar: centang atau "n perlu diisi" per halaman (hanya error).
- Tab Pengesahan: daftar syarat kurang + tombol "Isi/Pilih/Perbaiki sekarang".
- Pratinjau: panel Kelengkapan (error dan peringatan).
- Di kertas: penanda "Wajib diisi" (tidak ikut tercetak).

---

## 5. Desktop vs HP

### 5.1 HP dan tablet potret (< 1024px)

Ada dua tampilan, ditentukan oleh hak sunting:

| Kondisi | Tampilan |
|---|---|
| Draf yang boleh disunting akun ini | **Editor HP** |
| Selain itu (diajukan, berlaku, dicabut, akses lihat) dan saat melihat versi lama | **Mode baca** |

**Editor HP**
- Bilah atas: kembali ke Daftar SOP, judul + versi + status simpan, komentar (dengan jumlah), menu ⋯ (Versi, Bagikan, Urungkan, Ulangi, Panduan, Pengaturan).
- Halaman Identitas tidak menampilkan pratinjau kop.
- Navigasi bawah: Identitas, Dasar, Prosedur, Sahkan, Cetak, dengan jumlah isian wajib yang kurang. Disembunyikan saat mengetik.
- Prosedur: daftar kartu langkah atau Flowchart. Satu langkah diubah di lembar layar penuh; pelaksana diatur di lembar terpisah.
- **Naikkan/Turunkan** hanya menukar dua langkah Proses/Dokumen yang tersambung lurus. Mulai, Selesai, dan cabang tidak ikut.
- Komentar dibuka sebagai lembar dari bawah; langkah yang berkomentar punya tombol jumlah komentar.

**Mode baca**
- Bilah atas sama dengan editor HP: kembali, judul + versi + status, komentar, menu ⋯. Tab: Langkah, Flowchart, Dokumen.
- Membaca, pratinjau, cetak/PDF, komentar, setuju/tolak, tarik kembali pengajuan, bagikan.
- Pemilik SOP Berlaku bisa **Mulai revisi** dari menu ⋯.

**Hanya di layar ≥ 1024px:** pengaturan tampilan dokumen, impor JSON, template, mengganti nama judul dari bilah atas.

- Setelah masuk, HP membuka Daftar SOP (yang menunggu keputusan di atas). SPV/Manager punya tombol **+ SOP baru**.
- Panduan tidak muncul otomatis di HP; dibuka lewat menu.
- Membuka aplikasi tanpa SOP apa pun: di layar ≥ 1024px SPV/Manager langsung mendapat SOP kosong; di HP tampil Daftar SOP kosong dengan tombol **+ SOP baru**.
- Pembagian tampilan berlaku di antarmuka; server tidak membedakan perangkat.

### 5.2 Tata letak per lebar

| Lebar | Perilaku |
|---|---|
| < 640px | Menu ⋯; tombol Cetak penuh di Pratinjau; tab Pintasan disembunyikan |
| < 1024px | Editor HP atau mode baca (lihat 5.1) |
| ≥ 1280px | Dokumen/flowchart tampil di samping form |
| < 1600px | Sidebar otomatis ciut di Prosedur (bila belum pernah diatur) |
| Layar sentuh | Tombol dan kolom minimal 44px; teks kolom 16px (HP non-iPhone 14px) |

---

## 6. PDF & Distribusi

Ekspor PDF = dialog cetak browser. Tidak ada ekspor Word.

### 6.1 Susunan halaman

| Halaman | Isi | Orientasi |
|---|---|---|
| 1. Sampul | Kop, identitas, riwayat, distribusi, pengesahan | Selalu potret |
| 2. Dasar SOP | Hanya bila ada isinya | Selalu potret |
| 3+. Prosedur | Tabel + flowchart swimlane | Otomatis: ≤2 pelaksana potret, ≥3 lanskap |

### 6.2 Yang ikut tercetak

- **Kop:** logo (atau kotak "SOP"), instansi, unit, alamat, nomor, revisi, halaman, judul, cap status.
- **Identitas:** nomor, versi, unit, penyusun, status, klasifikasi, tanggal pembuatan/ditetapkan/efektif/revisi/tinjau ulang, jumlah halaman.
- **Riwayat Perubahan:** bila sudah pernah terbit.
- **Daftar Distribusi:** hanya entri yang diisi manual.
- **Lembar Pengesahan:** jabatan, nama, tanggal, gambar tanda tangan (atau "Terverifikasi Elektronik"). Kotak pemeriksa hilang untuk SOP buatan Manager.
- **Dasar SOP:** tujuan, ruang lingkup, definisi, dasar hukum, pelaksana & kualifikasi, keterkaitan, peralatan, peringatan, rekaman, dokumen terkait.
- **Prosedur:** No, uraian, flowchart, Kelengkapan, Waktu, Output, Keterangan, badge KONTROL, kode form, legenda.
- **Kepala halaman** (hal. 2 dst.) dan **kaki halaman** dengan "Dicetak: nama (waktu)".

### 6.3 Yang TIDAK tercetak

- Komentar, Log Aktivitas.
- Alasan penolakan, alasan pencabutan, catatan persetujuan.
- Daftar Bagikan.
- Uraian perubahan revisi yang belum terbit (tidak masuk tabel riwayat).
- Sidebar, bilah atas, banner, tombol, penanda "Wajib diisi", sorotan bagian aktif.

### 6.4 Penanda status saat cetak

| Status | Watermark | Kaki halaman |
|---|---|---|
| Berlaku | Tidak ada | DOKUMEN TERKENDALI |
| Draf / diproses | DRAF · TIDAK TERKENDALI | SALINAN DRAF |
| Dicabut / versi lama | TIDAK BERLAKU | DOKUMEN KEDALUWARSA |

**Status Salinan di tabel distribusi:** Berlaku + Cetak = "Terkendali"; Berlaku + Elektronik = "Tidak terkendali bila dicetak"; belum berlaku = "Tidak terkendali (draf)". ⚠ Untuk dokumen Dicabut tertulis "Tidak terkendali (draf)".

### 6.5 Pengaturan tampilan (tersimpan di SOP)

| Bisa diubah | Pilihan |
|---|---|
| Orientasi prosedur | Selalu otomatis (1–2 pelaksana potret, ≥3 lanskap) |
| Huruf | Bawaan, Times, Arial |
| Ukuran | 8–12 pt (potret dibatasi 10 pt); bawaan 9 |
| Kerapatan | Rapat, Normal, Lega |
| Baris opsional kosong | Sembunyikan atau tampilkan |
| Kolom Keterangan | Nyala/mati (muncul hanya bila ada isi) |
| Ruang tanda tangan basah | Nyala/mati |

- **Selalu aktif:** kop, tabel identitas, Mutu baku, kepala halaman.
- ⚠ Mematikan "Ruang tanda tangan basah" menghilangkan **seluruh Lembar Pengesahan**, termasuk tanda tangan digital, padahal teks aplikasi menyebut cap digital tetap dicetak.
- Baris flowchart tidak dipotong antarhalaman.
- Ctrl+P mencatat "dicetak" walau dialog cetak lalu dibatalkan.

### 6.6 Tabel prosedur di dokumen cetak

- Tiap langkah punya barisnya sendiri dan berurutan ke bawah; cabang sejajar tidak digabung dalam satu baris.
- Panah yang menyeberang halaman tidak digambar sebagai garis terpotong: asal diberi penanda "ke N", tujuan diberi "dari N".
- Dua pilihan per SOP (panel Tampilan; di HP pada tab Cetak): "Penanda antarhalaman" (bawaan nyala) dan "Ringkas garis kembali yang jauh" (bawaan mati, juga berlaku di flowchart editor). Garis kembali selalu masuk dari samping simbol tujuan.
- Atur satu garis (hanya saat menyunting, bukan mode baca): ketuk/klik garis di flowchart editor, pilih sisi keluar (Kiri/Bawah/Kanan; sisi yang dipakai cabang lain nonaktif) dan "Garis penuh" atau penanda "ke N"; "Kembalikan ke otomatis" menghapus pilihan. Yang disimpan hanya pilihannya (bukan posisi), berlaku juga di PNG dan PDF, dan gugur bila tujuan cabang diganti. Garis penuh yang menyeberang halaman tetap diberi penanda bila "Penanda antarhalaman" nyala.

---

## 7. Mekanisme Lain

### 7.1 Editor Prosedur

- Lima jenis langkah: Mulai, Proses, Keputusan, Dokumen, Selesai.
- Satu pelaksana = satu lajur; bisa digeser; minimal satu.
- Sisipkan langkah otomatis menyambung sebelum dan sesudahnya. Enter menambah langkah.
- Hapus langkah: panah disambung ke tujuan tunggalnya; ada toast Urungkan.
- Hapus pelaksana: langkahnya pindah ke lajur sebelah (dengan konfirmasi bila terpakai).
- Duplikat langkah tidak membawa sambungan.
- "Teks pada simbol" maksimal 40 karakter.
- Flowchart otomatis; klik simbol melompat ke barisnya.
- **Unduh PNG:** flowchart berwarna ukuran penuh, berisi judul, nomor, versi, status, dan keterangan titik kontrol / garis putus-putus.
- Keputusan: cabang pertama keluar dari sisi kanan, cabang berikutnya dari bawah.

### 7.2 Nomor SOP dan folder

- Pola `SOP/{unit}/{seq}/{year}`, urutan 3 digit per unit per tahun.
- Nomor tidak dipakai ulang dan tidak bisa diubah.
- Server pemberi keputusan akhir; bila bentrok, diberi nomor baru.
- Folder hanya bisa dibuat, tidak bisa diubah atau dihapus. Nama unik per induk.
- **SOP tidak bisa dihapus oleh siapa pun.**

### 7.3 Navigasi

- Panel Berkas: Terbaru, Menunggu keputusan Anda, Dari departemen lain, folder, pencarian judul.
- Lencana angka = jumlah SOP menunggu keputusan. Tidak ada notifikasi email.
- Saat masuk, dibuka: SOP terakhir → yang menunggu keputusan → milik/dibagikan terbaru.

### 7.4 Simpan dan sinkronisasi

| Hal | Perilaku |
|---|---|
| Simpan otomatis | Ditunda 500 ms |
| Tarik perubahan | Tiap 15 detik dan saat tab aktif kembali |
| Gagal simpan | Coba ulang 5, 10, 20, 30 detik, dan saat online lagi |
| Tutup tab saat belum tersimpan | Browser memperingatkan |
| Konflik | Digabung tiga arah; bidang sama diubah dua pihak = ditolak |
| Urungkan | 100 langkah; ketikan < 600 ms digabung |
| Penyimpanan | Satu baris JSON di Postgres; batas request Vercel 4,5 MB |

### 7.5 Akun dan keamanan

- Akun hanya dibuat admin; tidak ada daftar atau ganti kata sandi mandiri.
- Kata sandi minimal 12 karakter, di-hash scrypt.
- 5 kali gagal masuk dalam 10 menit → email terkunci sampai jendela habis.
- Sesi 12 jam; Keluar membatalkan sesi di semua perangkat.
- Pengguna mengubah namanya sendiri; jabatan hanya admin.
- Peran dan departemen tidak bisa diubah dari aplikasi.
- Akun nonaktif tidak bisa diaktifkan lagi dari aplikasi.
- Tanda tangan digambar di Pengaturan > Akun (PNG, maks. 60.000 karakter). Dokumen menyimpan salinan saat dicap.

### 7.6 Saat akun dinonaktifkan

1. Izin Bagikan akun itu di SOP orang lain dicabut (kecuali sedang ditunggu keputusannya).
2. Tahap yang menunggunya dialihkan otomatis **hanya bila ada tepat satu** pengganti berjabatan sama; selain itu menunggu. Dicek lagi saat akun Manager/Direktur baru dibuat.
3. SOP miliknya masuk "SOP tanpa pemilik"; admin mengalihkan ke SPV/Manager aktif.
4. SOP yang sedang diproses belum bisa dialihkan.
5. Versi dan cap lama tetap memuat nama lama.

### 7.7 Data, template, lainnya

- **Ekspor JSON:** SOP yang sedang dibuka.
- **Impor JSON:** hanya ke draf. Isi diganti; nomor, versi, tanggal buat/revisi, status, persetujuan, dan riwayat revisi tetap.
- ⚠ Pesan impor menyarankan "Urungkan", tetapi riwayat urungkan sudah dikosongkan.
- **Template:** 5 buah (surat domisili, peminjaman alat lab, pendaftaran pasien, surat masuk, CAPA) di `/template/<slug>`; hanya bisa dipakai di layar ≥ 1024px. ⚠ Tidak ada tautan ke sana dari editor.
- **Komentar:** target Umum, Informasi SOP, Dokumen, atau Langkah n; bisa dibalas; tidak bisa diubah atau dihapus.
- **Tampilan:** tema Polos / Luar angkasa; panduan muncul sekali; mode demo `NEXT_PUBLIC_DEMO=1`.
- **Pintasan:** Ctrl+B sidebar, Ctrl+Z, Ctrl+Shift+Z / Ctrl+Y, Ctrl+P, Esc, Enter (langkah), Ctrl+Enter (komentar).

---

## 8. Catatan ⚠

| # | Temuan | Dasar |
|---|---|---|
| 1 | Admin bootstrap bisa mencabut SOP | Diuji |
| 2 | Draf revisi selamat dari pencabutan dan bisa menghidupkan SOP lagi | Diuji |
| 3 | "Ruang tanda tangan basah" mati = Lembar Pengesahan hilang | Baca kode |
| 4 | Panduan menyebut buat/ganti nama/duplikat draf, tetapkan versi, dan pulihkan versi; **tidak ada tombolnya** (fungsinya ada di kode) | Baca kode |
| 5 | Pesan impor menyuruh Urungkan, padahal tidak bisa | Baca kode |
| 6 | Status "Menunggu pengesahan" tercetak "DISETUJUI" | Baca kode |
| 7 | Distribusi dokumen Dicabut tertulis "(draf)" | Baca kode |
| 8 | Log cetak memakai versi dokumen aktif, bukan versi yang dilihat | Baca kode |

"Baca kode" berarti belum dicoba di browser.

---

## 9. Alur Logika

Diagram menggambarkan perilaku kode saat ini, termasuk yang bertanda ⚠.

### 9.1 Penentuan hak akses

```mermaid
flowchart TD
  A["Akun membuka SOP"] --> B{"Sedang revisi Draf, dan akun bukan Admin, Pemilik, atau Editor?"}
  B -- Ya --> C{"Dibagikan, Direktur, atau sedepartemen?"}
  C -- Ya --> P["Baca versi Berlaku saja"]
  C -- Tidak --> X["Tidak ada akses"]
  B -- Tidak --> D{"Pemilik atau dibagikan?"}
  D -- Ya --> E["Akses sesuai perannya"]
  D -- Tidak --> F{"Admin, atau Manager sedepartemen?"}
  F -- Ya --> G["Baca semua, termasuk draf"]
  F -- Tidak --> H{"Pernah terbit atau dicabut, dan sedepartemen atau Direktur?"}
  H -- Ya --> P
  H -- Tidak --> X
```

### 9.2 Pengajuan sampai terbit

```mermaid
flowchart TD
  D["Draf"] --> S{"Penyusun menekan Ajukan: tanpa error, ada tanda tangan, pemeriksa dan pengesah valid?"}
  S -- Tidak --> D
  S -- Ya --> M{"Penyusun seorang Manager?"}
  M -- Tidak --> R["Menunggu pemeriksaan"]
  M -- Ya --> A["Menunggu pengesahan"]
  R -- "Setuju" --> A
  R -- "Tolak (wajib alasan)" --> D
  R -- "Tarik kembali" --> D
  A -- "Setuju" --> B["Berlaku: versi disimpan, riwayat revisi ditambah"]
  A -- "Tolak (wajib alasan)" --> D
  A -- "Tarik kembali" --> D
```

Keputusan ditolak (409) bila pengajuan sudah berubah sejak dibuka.

### 9.3 Revisi dan pencabutan

```mermaid
flowchart TD
  B["Berlaku"] -- "Pemilik: Mulai revisi" --> D["Draf revisi, versi lama tetap Berlaku"]
  D -- "Pemilik: Batalkan revisi" --> B
  D -- "Ajukan dan disahkan" --> N["Versi baru Berlaku, versi lama obsolete"]
  B -- "Direktur atau Admin ⚠: Cabut" --> C["Dicabut"]
  D -- "Cabut versi Berlaku" --> Z["⚠ Versi lama Dicabut, draf revisi tetap ada"]
  Z -- "Ajukan dan disahkan" --> N
```

Revisi yang sedang diproses mengikuti alur 9.2.

### 9.4 Simpan otomatis dan konflik

```mermaid
flowchart TD
  E["Ada perubahan"] --> T["Tunggu 500 ms"]
  T --> M{"Bidang yang sama diubah pihak lain?"}
  M -- Ya --> K["Konflik: gagal simpan, tidak diulang otomatis"]
  M -- Tidak --> S["Kirim ke server"]
  S --> V{"Revisi server masih sama?"}
  V -- Tidak --> G["Gabung ulang, maksimal 3 percobaan"]
  G --> M
  V -- Ya --> H{"Hak akses dan status sah?"}
  H -- Tidak --> F["Ditolak (403)"]
  H -- Ya --> O["Tersimpan"]
```

Bila 3 percobaan habis, atau jaringan dan server bermasalah, simpan diulang otomatis (5, 10, 20, 30 detik).

### 9.5 Akun dinonaktifkan

```mermaid
flowchart TD
  N["Admin menonaktifkan akun"] --> S["Izin bagikan akun dicabut, kecuali sedang ditunggu keputusannya"]
  S --> W{"Akun sedang ditunggu keputusannya?"}
  W -- Ya --> C{"Tepat satu pengganti berjabatan sama?"}
  C -- Ya --> R["Tahap dialihkan otomatis"]
  C -- Tidak --> Q["SOP menunggu"]
  N --> O{"Akun punya SOP sendiri?"}
  O -- Ya --> P{"SOP sedang diproses?"}
  P -- Ya --> L["Putuskan atau tolak dulu"]
  L --> P
  P -- Tidak --> A["Admin mengalihkan ke SPV atau Manager aktif"]
```
