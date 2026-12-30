import { expect, test } from "@playwright/test";
import { bukaTab, masuk } from "./helpers";

test("tanpa sesi, membuka editor diarahkan ke layar masuk", async ({ page }) => {
  await page.goto("/editor/sop_tanpa_sesi");
  await expect(page).toHaveURL(/\/masuk$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Masuk");
});

test("setelah masuk, SOP baru langsung bernomor otomatis, terkunci, dan unitnya terisi dari akun", async ({ page }) => {
  await masuk(page, "Sekar Ayuningtyas");
  // SOP yang pertama terbuka bisa berupa mode baca, jadi SOP baru dibuat dulu lewat daftar berkas
  const sebelum = page.url();
  await page.locator("header button[aria-expanded]").first().click();
  await page.getByRole("button", { name: /^SOP baru/ }).click();
  await expect(page).not.toHaveURL(sebelum);
  await bukaTab(page, "Identitas");
  const nomor = page.getByLabel("Nomor SOP");
  await expect(nomor).toHaveValue(/^SOP\/KEU\/\d{3}\/\d{4}$/);
  await expect(nomor).toHaveAttribute("readonly", "");
  // Unit kini tampil lengkap dengan induknya ("Divisi Administrasi · Bagian Keuangan"), jadi dicocokkan dari ujungnya.
  await expect(page.getByLabel("Unit kerja")).toHaveValue(/Keuangan$/);

  await page.reload();
  await bukaTab(page, "Identitas");
  await expect(page.getByLabel("Nomor SOP")).toHaveValue(/^SOP\/KEU\/\d{3}\/\d{4}$/);
});

test("SOP milik satu akun tidak bisa dibuka akun lain yang belum diberi akses", async ({ page }) => {
  await masuk(page, "Laras Wulandari");
  const milikRina = page.url();

  await masuk(page, "Sekar Ayuningtyas"); // masuk() mengakhiri sesi Laras lebih dulu

  await page.goto(milikRina);
  await expect(page.getByRole("heading", { level: 1, name: "SOP ini tidak bisa dibuka" })).toBeVisible();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("tidak ditemukan");
});

test("dengan sesi aktif, membuka halaman masuk langsung membawa ke editor", async ({ page }) => {
  await masuk(page, "Laras Wulandari");
  await page.goto("/masuk");
  await expect(page).toHaveURL(/\/editor\//);
});
