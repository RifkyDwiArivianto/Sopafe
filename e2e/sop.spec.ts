import { expect, test } from "@playwright/test";
import { masuk, bukaTab, tutupPanduan } from "./helpers";

test("buat SOP dari template, ubah satu langkah, muat ulang, buka pratinjau cetak", async ({ page }) => {
  await masuk(page);
  await page.goto("/template/surat-desa");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("surat keterangan domisili");
  await page.getByRole("button", { name: "Pakai template ini" }).click();

  await expect(page).toHaveURL(/\/editor\/sop_/);
  await bukaTab(page, "Prosedur");
  await expect(page.locator('ol[aria-label="Daftar langkah"] > li')).toHaveCount(10);

  const uraian = page.getByLabel(/Uraian langkah \d+/);
  await uraian.nth(1).fill("Mengajukan permohonan di loket");
  await expect(page.locator('[data-save-status="tersimpan"]')).toBeAttached(); // data kini disimpan di database, bukan di browser

  await page.reload();
  await bukaTab(page, "Prosedur");
  await expect(page.getByLabel(/Uraian langkah \d+/).nth(1)).toHaveValue("Mengajukan permohonan di loket");

  await bukaTab(page, "Pratinjau dan cetak");
  await expect(page.locator(".sop-page").first()).toBeVisible();
  expect(await page.locator("section.sop-page").count()).toBeGreaterThanOrEqual(2);
});

test("pemeriksa kelengkapan: masalah ditampilkan, bisa dibuka, dan cetak butuh konfirmasi", async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 }); // di bawah 1600px Prosedur memakai rail tanpa menu halaman
  await page.addInitScript(() => {
    (window as unknown as { __printed: number }).__printed = 0;
    window.print = () => { (window as unknown as { __printed: number }).__printed++; };
  });
  await masuk(page);
  await page.goto("/template/pendaftaran-pasien");
  await page.getByRole("button", { name: "Pakai template ini" }).click();
  await bukaTab(page, "Prosedur");
  await expect(page.locator('ol[aria-label="Daftar langkah"] > li')).toHaveCount(10);

  // Rusak: jadikan langkah 2 sebuah keputusan; cabangnya belum punya tujuan
  await page.getByLabel(/Uraian langkah \d+/).nth(1).click(); // membuka pengaturan langkah 2
  await page.getByLabel("Jenis langkah").selectOption("decision");
  await bukaTab(page, "Pratinjau dan cetak");
  const panel = page.getByRole("region", { name: "Pemeriksaan kelengkapan" });
  await expect(panel).toContainText("cabang yang belum diarahkan");
  await expect(panel).toContainText("Nama instansi");

  await page.getByRole("button", { name: "Cetak / simpan PDF" }).click();
  await expect(page.getByRole("button", { name: "Cetak tetap" })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { __printed: number }).__printed)).toBe(0);
  await page.getByRole("button", { name: "Cetak tetap" }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { __printed: number }).__printed)).toBe(1);

  // tombol temuan kini berlabel Isi, Pilih, atau Perbaiki; pilih temuan cabang karena ia mengarah ke Prosedur
  await panel.getByRole("listitem").filter({ hasText: "cabang yang belum diarahkan" }).first().getByRole("button").click();
  await expect(page.locator("#sidebar").getByRole("button", { name: /^Prosedur/ })).toHaveAttribute("aria-current", "page");
});

test("SOP yang sehat tidak menampilkan masalah struktur", async ({ page }) => {
  await masuk(page);
  await page.goto("/template/peminjaman-alat-lab");
  await page.getByRole("button", { name: "Pakai template ini" }).click();
  await bukaTab(page, "Pratinjau dan cetak");
  const panel = page.getByRole("region", { name: "Pemeriksaan kelengkapan" });
  await expect(panel).toBeVisible();
  // Template sengaja menyisakan isian identitas (instansi, tanggal, tujuan) untuk diisi pengguna; yang diuji di sini struktur alurnya.
  await expect(panel).not.toContainText("cabang yang belum diarahkan");
});

test("halaman Dokumen: penanda isian kosong, pengaturan tampilan, dan reset", async ({ page }) => {
  await masuk(page);
  await page.goto("/template/pendaftaran-pasien");
  await page.getByRole("button", { name: "Pakai template ini" }).click();
  await bukaTab(page, "Pratinjau dan cetak");

  // penanda kuning di pratinjau membuka isian yang bersangkutan
  await page.getByRole("button", { name: "Nama instansi / usaha belum diisi" }).click();
  await expect(page.locator("#sidebar").getByRole("button", { name: /^Identitas/ })).toHaveAttribute("aria-current", "page");
  await expect(page.locator("#meta-organization")).toBeFocused();

  // pengaturan tampilan langsung berlaku di pratinjau
  await bukaTab(page, "Pratinjau dan cetak");
  await page.getByRole("tab", { name: "Tampilan" }).click();
  await expect(page.getByText("Disusun oleh")).toBeVisible();
  await page.getByRole("switch", { name: /Ruang tanda tangan basah/ }).uncheck();
  await expect(page.getByText("Disusun oleh")).toBeVisible(); // lembar pengesahan tetap ada
  await page.getByRole("button", { name: "Besarkan huruf" }).click();
  await expect(page.getByText("10 pt")).toBeVisible();
  await page.getByRole("radio", { name: /Times/ }).check();
  await expect(page.getByRole("radio", { name: /Times/ })).toBeChecked();

  await page.getByRole("button", { name: "Kembalikan ke standar" }).click();
  await expect(page.getByText("9 pt")).toBeVisible();
  await expect(page.getByText("Disusun oleh")).toBeVisible();
});

test("penyunting yang dibagikan tidak melihat tombol Ajukan, melainkan nama penyusun", async ({ page }) => {
  await masuk(page);
  await page.goto("/template/surat-desa");
  await page.getByRole("button", { name: "Pakai template ini" }).click();
  await expect(page).toHaveURL(/\/editor\/sop_/);
  const url = new URL(page.url()).pathname;
  await tutupPanduan(page);

  await page.getByRole("button", { name: "Bagikan", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: /Bagikan/ });
  await dialog.getByLabel("Hak akses").selectOption("Dapat menyunting");
  await dialog.getByLabel("Cari orang").fill("Sekar");
  await dialog.getByRole("button", { name: "Tambah" }).click();
  await expect(dialog.getByLabel("Peran untuk Sekar Ayuningtyas")).toHaveValue("Dapat menyunting");
  await expect(page.locator('[data-save-status="tersimpan"]')).toBeAttached();
  await dialog.getByRole("button", { name: "Selesai" }).click();
  await bukaTab(page, "Pengesahan dan revisi");
  await expect(page.getByRole("button", { name: /^Ajukan untuk/ })).toBeVisible();

  await masuk(page, "Sekar Ayuningtyas");
  await page.goto(url);
  await tutupPanduan(page);
  await bukaTab(page, "Pengesahan dan revisi");
  await expect(page.getByText("Hanya Laras Wulandari (penyusun) yang dapat mengajukan SOP ini.")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Ajukan untuk/ })).toHaveCount(0);
  await page.screenshot({ path: `${process.env.SHOT_DIR ?? "test-results"}/penyunting-desktop.png` });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await page.getByRole("navigation", { name: "Bagian SOP" }).getByRole("button", { name: /^Pengesahan/ }).click();
  await expect(page.getByText("Hanya Laras Wulandari (penyusun)")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Ajukan untuk/ })).toHaveCount(0);
  await page.getByText("Hanya Laras Wulandari (penyusun)").scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${process.env.SHOT_DIR ?? "test-results"}/penyunting-hp.png` });
});

test("editor HP: Dasar SOP memakai bagian lipat tanpa melebar ke samping", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await masuk(page);
  await page.goto("/editor/sop_demo_pinjam_lab");
  await page.getByRole("navigation", { name: "Bagian SOP" }).getByRole("button", { name: /^Dasar/ }).click();
  const legal = page.getByLabel(/^Dasar hukum/);
  await expect(legal).toBeHidden();
  await page.locator("summary", { hasText: "Acuan" }).click();
  await legal.fill("Peraturan internal laboratorium tentang peminjaman alat dan tanggung jawab peminjam nomor 12 tahun 2026");
  await page.locator("summary", { hasText: "Acuan" }).click();
  await expect(page.locator("summary", { hasText: "Acuan" })).toContainText("1/2");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("editor HP: tab Cetak langsung menampilkan dokumen, pemeriksaan diringkas", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 740 });
  await masuk(page);
  await page.goto("/editor/sop_demo_pinjam_lab");
  await page.getByRole("navigation", { name: "Bagian SOP" }).getByRole("button", { name: /^Pratinjau/ }).click();
  const panel = page.getByRole("region", { name: "Pemeriksaan kelengkapan" });
  await expect(page.locator(".sop-page").first()).toBeInViewport({ ratio: 0.3 });
  await page.screenshot({ path: `${process.env.SHOT_DIR ?? "test-results"}/cetak-hp.png` });
  await page.getByRole("button", { name: "Cetak / Simpan PDF" }).click();
  await expect(panel.getByRole("button", { name: "Cetak tetap" })).toBeInViewport();
  await panel.getByRole("button", { name: "Perbaiki dulu" }).click();
  await panel.getByRole("button", { name: /Tujuan SOP/ }).click();
  await expect(page.locator("#meta-purpose")).toBeFocused();
});

test("editor HP: penanda garis flowchart bisa dinyalakan dan dimatikan", async ({ page }) => {
  await masuk(page);
  await page.goto("/template/penanganan-ketidaksesuaian-capa");
  await page.getByRole("button", { name: "Pakai template ini" }).click();
  await expect(page).toHaveURL(/\/editor\/sop_/);
  await tutupPanduan(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("navigation", { name: "Bagian SOP" }).getByRole("button", { name: /^Pratinjau/ }).click();
  const doc = page.locator(".sop-doc");
  await expect(doc.getByText(/^ke \d+$/).first()).toBeAttached();
  await page.locator("summary", { hasText: "Garis flowchart" }).click();
  await page.getByRole("checkbox", { name: /Penanda antarhalaman/ }).uncheck();
  await expect(doc.getByText(/^ke \d+$/)).toHaveCount(0);
  await page.getByRole("checkbox", { name: /Ringkas garis kembali/ }).check();
  await expect(doc.getByText(/^ke \d+$/).first()).toBeAttached();
  await page.screenshot({ path: `${process.env.SHOT_DIR ?? "test-results"}/pilihan-garis.png` });
});

test("editor HP: satu garis flowchart bisa diatur, tersimpan, dan dikembalikan ke otomatis", async ({ page }) => {
  await masuk(page);
  await page.goto("/template/penanganan-ketidaksesuaian-capa");
  await page.getByRole("button", { name: "Pakai template ini" }).click();
  await expect(page).toHaveURL(/\/editor\/sop_/);
  await tutupPanduan(page);
  await page.setViewportSize({ width: 390, height: 844 });
  const nav = page.getByRole("navigation", { name: "Bagian SOP" });
  const bukaFlowchart = async () => {
    await nav.getByRole("button", { name: /^Prosedur/ }).click();
    await page.getByRole("group", { name: "Tampilan" }).getByRole("button", { name: "Flowchart" }).click();
  };
  await bukaFlowchart();
  const chart = page.getByRole("region", { name: /Kanvas flowchart/ });
  const line = chart.getByRole("button", { name: /^Garis Tidak: / }).first();
  /* nama lengkap dipakai lagi setelah muat ulang: urutan garis di gambar berubah saat salah satunya jadi penanda */
  const lineName = (await line.getAttribute("aria-label"))!;
  await line.focus();
  await page.keyboard.press("Enter");
  const sheet = page.getByRole("group", { name: /^Garis "Tidak"/ });
  await expect(sheet).toBeInViewport();
  await expect(sheet.getByRole("button", { name: "Kembalikan ke otomatis" })).toBeDisabled();
  await sheet.getByRole("button", { name: /^Penanda/ }).click();
  await expect(sheet.getByRole("button", { name: /^Penanda/ })).toHaveAttribute("aria-pressed", "true");
  const free = sheet.locator('button[aria-pressed="false"]:not([disabled])', { hasText: /^(Kiri|Bawah|Kanan)$/ }).first();
  const side = (await free.textContent())!;
  await free.click();
  await expect(sheet.getByRole("button", { name: side })).toHaveAttribute("aria-pressed", "true");
  await page.screenshot({ path: `${process.env.SHOT_DIR ?? "test-results"}/atur-garis.png` });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await expect(page.locator('[data-save-status="tersimpan"]')).toBeAttached();

  await page.reload();
  await bukaFlowchart();
  await chart.getByRole("button", { name: lineName, exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(sheet.getByRole("button", { name: side })).toHaveAttribute("aria-pressed", "true");
  await sheet.getByRole("button", { name: "Kembalikan ke otomatis" }).click();
  await expect(sheet.getByRole("button", { name: "Kembalikan ke otomatis" })).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
});
