import AxeBuilder from "@axe-core/playwright";
import { bukaPengaturan, bukaTab, masuk, tutupPanduan } from "./helpers";
import { expect, test } from "@playwright/test";

test("fitur adaptasi mockup: pill sidebar, berkas & folder, draf & versi, komentar, alur, bagikan, dan pengaturan tema", async ({ page }) => {
  await masuk(page);
  await page.goto("/template/surat-desa");
  await page.getByRole("button", { name: "Pakai template ini" }).click();
  await expect(page.locator("#sidebar")).toBeVisible();
  await tutupPanduan(page);

  // 1. Sidebar: tab Struktur aktif, menu halaman kerja berpindah halaman
  const sidebar = page.locator("#sidebar");
  await expect(sidebar.getByRole("tab", { name: /Struktur/ })).toHaveAttribute("aria-selected", "true");
  await bukaTab(page, "Identitas");
  await expect(sidebar.getByRole("button", { name: /^Identitas/ })).toHaveAttribute("aria-current", "page");

  // Komen: tambah komentar
  await sidebar.getByRole("tab", { name: /Komen/ }).click();
  await sidebar.getByRole("button", { name: "Tulis komentar…" }).click();
  await sidebar.getByLabel("Isi komentar").fill("Mohon periksa lampiran KTP.");
  await sidebar.getByRole("button", { name: "Kirim" }).click();
  await expect(sidebar.getByText("Mohon periksa lampiran KTP.")).toBeVisible();

  // 2. Riwayat versi: SOP baru belum punya versi tersimpan
  await page.locator(".top-bar").getByRole("button", { name: "Kelola draf dan versi" }).click();
  const versiDlg = page.getByRole("dialog", { name: "Riwayat versi" });
  await expect(versiDlg.getByText("Versi tersimpan otomatis saat SOP disahkan.")).toBeVisible();
  await expect(versiDlg.getByRole("button", { name: /Jadikan versi tetap/ })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(versiDlg).toBeHidden();

  // 3. Berkas popup: folder bersarang & folder baru
  await page.getByRole("button", { name: /^(Semua departemen|SOP )/ }).first().click();
  const filesDlg = page.getByRole("dialog", { name: "Berkas SOP" });
  await expect(filesDlg).toBeVisible();
  await filesDlg.getByRole("button", { name: "Folder baru" }).click();
  await filesDlg.getByLabel("Nama folder baru").fill("Arsip Uji");
  await filesDlg.getByLabel("Nama folder baru").press("Enter");
  await expect(filesDlg.getByRole("button", { name: /Arsip Uji/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(filesDlg).toBeHidden();

  // 4. Dialog Bagikan terbuka dan bisa ditutup
  await page.getByRole("button", { name: "Bagikan", exact: true }).click();
  const shareDlg = page.getByRole("dialog", { name: /Bagikan/ });
  await expect(shareDlg).toBeVisible();
  await shareDlg.getByRole("button", { name: "Selesai" }).click();
  await expect(shareDlg).toBeHidden();

  // 5. Pengaturan: ganti tema Luar angkasa & nama pengguna + cek aksesibilitas
  await bukaPengaturan(page);
  const setDlg = page.getByRole("dialog", { name: "Pengaturan" });
  await expect(setDlg).toBeVisible();
  await setDlg.getByRole("button", { name: /Luar angkasa/ }).click();
  await expect(page.locator(".app-root")).toHaveAttribute("data-sidebar-theme", "space");

  const axeRes = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "best-practice"]).analyze();
  expect(axeRes.violations.map((x) => x.id)).toEqual([]);

  await setDlg.getByRole("button", { name: "Tutup" }).click();
  await expect(setDlg).toBeHidden();

  // 6. Ctrl+B menciutkan & membentangkan sidebar
  await page.locator("main").press("Control+b");
  await expect(sidebar).toHaveAttribute("data-collapsed", "true");
  await page.locator("main").press("Control+b");
  await expect(sidebar).toHaveAttribute("data-collapsed", "false");
});
