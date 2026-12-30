import { expect, type Page } from "@playwright/test";

/** Membuka dialog Pengaturan lewat blok pengguna di kiri bawah sidebar. */
export async function bukaPengaturan(page: Page) {
  await page.locator("#sidebar").getByRole("button", { name: "Pengaturan" }).click();
}

/** Kredensial akun simulasi yang dibuat oleh scripts/seed-demo.mjs untuk database uji. */
const DEMO_PASSWORD = "DemoSop2026!#1234";
const DEMO_USERS: Record<string, string> = {
  "Laras Wulandari": "laras@nusantaramitra.example",
  "Bagus Prakoso": "bagus@nusantaramitra.example",
  "Sekar Ayuningtyas": "sekar@nusantaramitra.example",
  "Danang Wibowo": "danang@nusantaramitra.example",
  "Endah Puspitasari": "endah@nusantaramitra.example",
  "Wahyu Nugroho": "wahyu@nusantaramitra.example",
  "Ratri Handayani": "ratri@nusantaramitra.example",
  "Galih Saputro": "galih@nusantaramitra.example",
};

/**
 * Masuk melalui formulir autentikasi aplikasi yang sebenarnya.
 * Bila masih ada sesi dari tes sebelumnya, sesi itu diakhiri terlebih dahulu.
 */
export async function masuk(page: Page, nama = "Laras Wulandari", opsi: { panduan?: boolean } = {}) {
  const email = DEMO_USERS[nama];
  if (!email) throw new Error(`Akun demo "${nama}" belum terdaftar di helper E2E.`);

  // Halaman masuk langsung meneruskan pemilik sesi ke editor, jadi sesi lama diakhiri lewat API lebih dulu
  // (tanpa sesi, panggilan ini tidak berbuat apa-apa).
  await page.request.post("/api/auth/logout");
  await page.goto("/masuk");
  const emailField = page.getByLabel("Email");
  const submitButton = page.getByRole("button", { name: "Masuk", exact: true });
  await expect(emailField).toBeVisible();
  await expect(submitButton).toBeEnabled();

  await emailField.fill(email);
  await page.getByLabel("Kata sandi").fill(DEMO_PASSWORD);
  await submitButton.click();
  // HP (< 1024px) berhenti di daftar SOP; layar lebar langsung membuka editor.
  if ((page.viewportSize()?.width ?? 1280) < 1024) {
    await expect(submitButton).toBeHidden();
    await expect(page).toHaveURL((url) => url.pathname === "/");
    return;
  }
  await expect(page).toHaveURL(/\/editor\//);
  // Panduan awal adalah dialog modal: scrim-nya menghalangi klik ke sidebar. Tutup, kecuali tes memang menguji panduan.
  if (opsi.panduan !== false) await tutupPanduan(page);
}

/**
 * Membuka halaman kerja editor. Di HP ia berupa tab di bilah bawah; di desktop berupa tombol navigasi
 * di sidebar (aria-current), jadi cari tab dulu lalu jatuh ke tombol sidebar.
 */
export async function bukaTab(page: Page, nama: string) {
  const escaped = nama.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const tab = page.getByRole("tab", { name: new RegExp(`^${escaped}(?:\\s|,|$)`) });
  if (await tab.isVisible()) {
    await tab.click();
    return;
  }
  const sidebar = page.locator("#sidebar");
  const nav = sidebar.getByRole("button", { name: new RegExp(`^${escaped}`) });
  const rail = sidebar.getByRole("button", { name: /^Struktur/ });
  // Di Prosedur pada layar < 1600px sidebar berupa rail ikon; tombol navigasi baru ada setelah rail dilebarkan.
  await expect(nav.or(rail).first()).toBeVisible();
  if (!(await nav.first().isVisible())) await rail.click();
  await nav.click();
}

/** Panduan awal adalah dialog modal "Panduan penggunaan". Di layar dengan pratinjau ada tombol "Mengerti" lain
 *  (pengingat penanda isian), jadi tombolnya selalu dicari di dalam dialog agar tidak ambigu. */
export const panduan = (page: Page) => page.getByRole("dialog", { name: "Panduan penggunaan" });

/** Tutup panduan bila muncul (maks. 3 detik). Tidak gagal bila panduan memang tidak tampil. */
export async function tutupPanduan(page: Page) {
  const dialog = panduan(page);
  const muncul = await dialog.waitFor({ state: "visible", timeout: 3000 }).then(() => true, () => false);
  if (muncul) {
    await dialog.getByRole("button", { name: "Mengerti" }).click();
    await expect(dialog).toBeHidden();
  }
}
export const tutupPanduanBilaAda = tutupPanduan;
