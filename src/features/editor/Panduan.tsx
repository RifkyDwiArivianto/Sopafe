"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type Bagian = { id: string; judul: string; isi: ReactNode };

const Kbd = ({ children }: { children: ReactNode }) => (
  <kbd className="rounded bg-[#eef1f6] px-1.5 py-0.5 font-sans text-xs text-ink">{children}</kbd>
);
const B = ({ children }: { children: ReactNode }) => <b className="font-semibold text-ink">{children}</b>;
const Sub = ({ children }: { children: ReactNode }) => <h3 className="mt-4 text-sm font-semibold first:mt-0">{children}</h3>;
const Ul = ({ children }: { children: ReactNode }) => <ul className="mt-1.5 list-disc space-y-1 pl-5">{children}</ul>;
const Ol = ({ children }: { children: ReactNode }) => <ol className="mt-1.5 list-decimal space-y-1 pl-5">{children}</ol>;

const BAGIAN: Bagian[] = [
  {
    id: "mulai",
    judul: "Mulai cepat",
    isi: (
      <>
        <Ol>
          <li>Buka <B>Prosedur</B>, lalu isi nama pelaksana. Setiap pelaksana menjadi satu lajur flowchart.</li>
          <li>Tambahkan langkah di tabel Prosedur. Flowchart tersusun otomatis mengikuti urutannya.</li>
          <li>Lengkapi <B>Identitas</B>, <B>Dasar SOP</B>, dan <B>Pengesahan dan revisi</B>, lalu buka <B>Pratinjau dan cetak</B>.</li>
        </Ol>
        <p className="mt-3">
          Sidebar kiri menampilkan lima bagian dokumen. Tanda centang berarti bagian itu sudah lengkap; tulisan seperti &ldquo;2 perlu diisi&rdquo; menunjukkan berapa isian wajib yang masih kosong.
          Isian wajib ditandai <span className="font-bold text-danger" aria-hidden>*</span> merah. Perubahan tersimpan otomatis di database.
        </p>
        <p className="mt-2">Klik simbol di flowchart untuk melompat ke barisnya di tabel Prosedur.</p>
      </>
    ),
  },
  {
    id: "menyusun",
    judul: "Menyusun SOP",
    isi: (
      <>
        <Sub>Identitas</Sub>
        <Ul>
          <li>Kop: nama instansi atau usaha, unit kerja, serta alamat dan kontak (opsional). Logo bisa ditambahkan dan akan diperkecil otomatis.</li>
          <li>Judul, klasifikasi dokumen, dan tanggal pembuatan, efektif, serta tinjau ulang. Klik di mana saja pada kolom tanggal untuk membuka kalender.</li>
          <li>Nomor SOP, versi, dan tanggal revisi diatur otomatis dan tidak bisa diubah manual.</li>
        </Ul>
        <Sub>Dasar SOP</Sub>
        <p className="mt-1.5">Tujuan dan ruang lingkup wajib diisi. Dasar hukum, kualifikasi pelaksana, keterkaitan dengan SOP lain, peralatan, peringatan, dan pencatatan bersifat opsional, tetapi dianjurkan untuk dokumen yang akan diaudit.</p>
        <Sub>Prosedur</Sub>
        <Ul>
          <li><B>Pelaksana</B>: satu pelaksana = satu lajur. Menghapus pelaksana yang masih dipakai memindahkan langkahnya ke lajur sebelahnya; bisa diurungkan dengan <Kbd>Ctrl Z</Kbd>.</li>
          <li><B>Langkah</B>: tulis kegiatan lalu tekan <Kbd>Enter</Kbd> untuk menambah langkah di bawahnya. Langkah yang disisipkan tersambung otomatis di antara dua langkah.</li>
          <li><B>Jenis langkah</B>: Mulai, Proses, Keputusan, Dokumen, dan Selesai. Langkah Selesai tidak punya langkah berikutnya.</li>
          <li><B>Keputusan</B> wajib punya minimal dua cabang dan tiap cabang diberi label, misalnya Ya dan Tidak.</li>
          <li><B>Waktu</B> wajib diisi untuk langkah Proses dan Keputusan, misalnya &ldquo;1 hari kerja&rdquo;. Kelengkapan, Output, dan Keterangan (Mutu baku) opsional.</li>
          <li>&ldquo;Teks pada simbol&rdquo; adalah versi singkat uraian yang ditulis di dalam kotak flowchart pada dokumen cetak. Bila dikosongkan, dipakai uraian lengkap.</li>
          <li>Dokumen atau formulir yang dipakai pada suatu langkah bisa dikaitkan lewat &ldquo;Dokumen terkait&rdquo;.</li>
        </Ul>
        <Sub>Flowchart</Sub>
        <p className="mt-1.5">Flowchart dibuat otomatis dari langkah dan cabang. Anda tidak perlu menggambar atau memindahkan simbol. Jika lebih lebar dari panel, geser ke samping (<Kbd>Shift</Kbd> + roda mouse).</p>
      </>
    ),
  },
  {
    id: "pengesahan",
    judul: "Pengesahan",
    isi: (
      <>
        <Sub>Alur persetujuan</Sub>
        <p className="mt-1.5">Penyusun (SPV) &rarr; pemeriksa (Manager) &rarr; pengesah (Direktur). SOP yang disusun Manager langsung diajukan ke Direktur. Status dokumen: Draf, Menunggu pemeriksaan, Menunggu pengesahan, Berlaku, lalu Dicabut.</p>
        <Sub>Mengajukan</Sub>
        <Ol>
          <li>Buat tanda tangan Anda di <B>Pengaturan &rarr; Akun</B> (cukup sekali).</li>
          <li>Buka <B>Pengesahan dan revisi</B> dan pilih pemeriksa serta pengesah.</li>
          <li>Tombol <B>Ajukan untuk ditinjau</B> aktif bila semua syarat wajib terpenuhi. Syarat yang kurang dicantumkan di bawah tombol, lengkap dengan tautan &ldquo;Isi sekarang&rdquo; yang membawa Anda ke isiannya.</li>
          <li>Selama diajukan, isi SOP dikunci. Penyusun bisa memakai <B>Tarik kembali pengajuan</B> untuk kembali ke Draf.</li>
        </Ol>
        <Sub>Memeriksa dan mengesahkan</Sub>
        <Ul>
          <li>Pemeriksa dan pengesah wajib membuat tanda tangan lebih dulu di <B>Pengaturan &rarr; Akun</B>.</li>
          <li><B>Setuju dan teruskan</B> (pemeriksa) atau <B>Setuju dan terbitkan</B> (pengesah). Catatan opsional bila setuju.</li>
          <li><B>Tolak dan kembalikan ke Draf</B> wajib disertai catatan; penyusun melihat alasannya di halaman ini lalu memperbaiki dan mengajukan kembali.</li>
        </Ul>
        <Sub>Setelah terbit</Sub>
        <Ul>
          <li><B>Riwayat revisi</B> terisi otomatis dari versi yang terbit.</li>
          <li><B>Mulai revisi</B>: pilih versi minor atau mayor. Nomor SOP tetap; versi lama digantikan saat versi baru berlaku.</li>
          <li><B>Daftar distribusi</B>: unit atau jabatan penerima salinan, beserta medianya.</li>
        </Ul>
      </>
    ),
  },
  {
    id: "draf",
    judul: "Draf dan versi",
    isi: (
      <>
        <p>Chip versi di bilah atas membuka riwayat versi. Di HP, pilih lewat menu titik tiga. Di HP dan tablet, draf yang boleh Anda sunting diisi lewat lima bagian di bilah bawah; SOP lain terbuka dalam mode baca. Di komputer juga begitu: bila SOP tidak bisa Anda sunting, yang tampil dokumennya beserta kartu Pengesahan dan riwayat keputusannya.</p>
        <Sub>Versi</Sub>
        <Ul>
          <li>Versi tersimpan otomatis saat SOP disahkan. Versi berlaku dan versi sebelumnya bisa dilihat dan dicetak (hanya baca).</li>
          <li><B>Batalkan revisi</B> (pemilik) membuang draf revisi dan kembali ke versi berlaku.</li>
          <li><B>Cabut SOP…</B> (Direktur) menghentikan SOP, termasuk revisi yang belum terbit. Alasan wajib diisi.</li>
          <li>Revisi baru dimulai dari <B>Pengesahan dan revisi</B>, bukan dari sini.</li>
        </Ul>
      </>
    ),
  },
  {
    id: "cetak",
    judul: "Pratinjau dan cetak",
    isi: (
      <>
        <p>Pratinjau menampilkan dokumen A4 apa adanya: sampul beridentitas, bagian bernomor, lalu uraian prosedur dengan flowchart.</p>
        <Sub>Pengaturan dokumen (panel kanan)</Sub>
        <Ul>
          <li>Ukuran huruf dan kerapatan baris. Orientasi kertas diatur otomatis (potret untuk 1–2 pelaksana, lanskap untuk 3 atau lebih).</li>
          <li>Tampilkan atau sembunyikan tabel identitas, kolom Keterangan, dan baris opsional yang kosong. Kop, Mutu baku, dan kepala halaman wajib sehingga tidak bisa dimatikan.</li>
          <li>Ruang tanda tangan basah. Bila dimatikan, lembar pengesahan dan cap digital tetap tercetak.</li>
        </Ul>
        <Sub>Mencetak</Sub>
        <Ol>
          <li>Periksa panel <B>Pemeriksaan kelengkapan</B>. Isian wajib yang kosong ditandai di dokumen dan bisa diperbaiki dari sana.</li>
          <li>Tekan <Kbd>Ctrl P</Kbd>, lalu pilih <B>Simpan sebagai PDF</B> atau printer. Bila masih ada yang kosong, aplikasi menanyakan &ldquo;Lanjutkan mencetak?&rdquo;.</li>
        </Ol>
        <p className="mt-3">Dokumen yang belum terbit diberi tanda air &ldquo;DRAF &middot; TIDAK TERKENDALI&rdquo;. Bila flowchart melintasi pergantian halaman, garis panah dipotong di tepi halaman tanpa kepala panah, dan kepala panah muncul di halaman tempat langkah tujuannya berada.</p>
      </>
    ),
  },
  {
    id: "tim",
    judul: "Berkas, tim, dan data",
    isi: (
      <>
        <Sub>Berkas</Sub>
        <p className="mt-1.5">Daftar SOP dikelompokkan dalam folder. Ada pintasan <B>Terbaru</B>, <B>Menunggu keputusan Anda</B> (SOP yang perlu Anda periksa atau sahkan), dan <B>Dari departemen lain</B>.</p>
        <Sub>Tim dan akses</Sub>
        <Ul>
          <li>Cari orang, pilih <B>Dapat menyunting</B> atau <B>Dapat melihat</B>, lalu Tambah. Hak akses bisa diubah atau dicabut kapan saja oleh pemilik.</li>
          <li>Pemeriksa dan pengesah otomatis mendapat akses lihat saat SOP diajukan.</li>
        </Ul>
        <Sub>Audit dan komentar</Sub>
        <Ul>
          <li>Tab <B>Audit</B> di sidebar mencatat aktivitas penting dokumen: pengajuan, keputusan, versi, bagikan, ekspor, dan cetak.</li>
          <li>Tab <B>Komen</B> untuk diskusi per dokumen: tulis komentar, kirim dengan <Kbd>Ctrl Enter</Kbd>, dan balas komentar yang ada.</li>
        </Ul>
        <Sub>Pengaturan</Sub>
        <Ul>
          <li><B>Tema aplikasi</B>: Polos atau Luar angkasa.</li>
          <li><B>Akun</B>: profil dan tanda tangan Anda. Admin juga membuat akun pengguna di sini.</li>
          <li><B>Data</B>: ekspor SOP ini sebagai JSON, atau impor berkas JSON ke draf ini sebagai cadangan.</li>
        </Ul>
      </>
    ),
  },
  {
    id: "tanya",
    judul: "Tanya jawab",
    isi: (
      <>
        <dl className="space-y-2.5">
          <div><dt className="font-semibold text-ink">Tombol Ajukan tidak bisa ditekan.</dt><dd>Ada syarat wajib yang belum lengkap (daftarnya tampil di bawah tombol, dengan tautan &ldquo;Isi sekarang&rdquo;), atau Anda belum membuat tanda tangan di Pengaturan &rarr; Akun. Bila Anda hanya diberi akses &ldquo;Dapat menyunting&rdquo;, tombolnya tidak ditampilkan: hanya penyusun yang bisa mengajukan.</dd></div>
          <div><dt className="font-semibold text-ink">SOP tidak bisa disunting.</dt><dd>SOP sedang ditinjau atau sudah disahkan, atau Anda hanya punya hak lihat. Tarik kembali pengajuan (penyusun) atau minta hak menyunting kepada pemilik.</dd></div>
          <div><dt className="font-semibold text-ink">Salah mengubah sesuatu.</dt><dd>Tekan <Kbd>Ctrl Z</Kbd>. Untuk kembali ke titik tertentu, pulihkan dari versi tetap.</dd></div>
          <div><dt className="font-semibold text-ink">Perlu cadangan di luar aplikasi.</dt><dd>Pengaturan &rarr; Data &rarr; Ekspor SOP ini (JSON).</dd></div>
        </dl>
      </>
    ),
  },
];

export default function Panduan({ onClose }: { onClose: () => void }) {
  const [aktif, setAktif] = useState(BAGIAN[0].id);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
  }, [aktif]);

  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    const next = e.key === "ArrowRight" || e.key === "ArrowDown" ? i + 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? i - 1 : null;
    if (next === null) return;
    e.preventDefault();
    const idx = (next + BAGIAN.length) % BAGIAN.length;
    setAktif(BAGIAN[idx].id);
    document.getElementById(`panduan-tab-${BAGIAN[idx].id}`)?.focus();
  };

  const bagian = BAGIAN.find((b) => b.id === aktif) ?? BAGIAN[0];

  return (
    <>
      <button type="button" className="pop-scrim no-print" aria-label="Tutup panduan" tabIndex={-1} onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="panduan-judul"
        className="pop-card no-print"
        style={{ left: "50%", top: "50%", transform: "translate(-50%, -50%)", width: 760, height: "min(640px, calc(100vh - 48px))" }}
      >
        <div className="px-6 pb-3 pt-5">
          <h2 id="panduan-judul" className="text-xl font-semibold">Panduan penggunaan</h2>
        </div>
        <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
          <div role="tablist" aria-label="Topik panduan" aria-orientation="vertical" className="flex shrink-0 gap-1 overflow-x-auto border-b border-line px-3 pb-2 sm:w-52 sm:flex-col sm:overflow-y-auto sm:border-b-0 sm:border-r sm:pb-0 sm:pr-3">
            {BAGIAN.map((b, i) => {
              const on = b.id === aktif;
              return (
                <button
                  key={b.id}
                  id={`panduan-tab-${b.id}`}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  aria-controls="panduan-isi"
                  tabIndex={on ? 0 : -1}
                  onClick={() => setAktif(b.id)}
                  onKeyDown={(e) => onTabKey(e, i)}
                  className={`shrink-0 rounded-lg px-3 py-2 text-left text-sm ${on ? "bg-action-soft font-semibold text-action-strong" : "text-ink hover:bg-[#eef1f6]"}`}
                >
                  {b.judul}
                </button>
              );
            })}
          </div>
          <div ref={bodyRef} id="panduan-isi" role="tabpanel" aria-labelledby={`panduan-tab-${bagian.id}`} tabIndex={0} className="min-h-0 flex-1 overflow-y-auto px-6 py-4 text-sm leading-relaxed text-muted">
            <h3 className="mb-2 text-lg font-semibold text-ink">{bagian.judul}</h3>
            {bagian.isi}
          </div>
        </div>
        <div className="flex justify-end border-t border-line px-6 py-3">
          <button type="button" className="btn btn-primary" autoFocus onClick={onClose}>Mengerti</button>
        </div>
      </div>
    </>
  );
}
