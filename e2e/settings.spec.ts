import { expect, test } from "@playwright/test";
import { bukaPengaturan, masuk, tutupPanduanBilaAda } from "./helpers";

test("pengaturan menjelaskan tiap bagian dan bisa dinavigasi dengan papan ketik", async ({ page }) => {
  await masuk(page);
  await tutupPanduanBilaAda(page);
  await bukaPengaturan(page);

  const dialog = page.getByRole("dialog", { name: "Pengaturan" });
  const tabs = dialog.getByRole("tablist", { name: "Bagian pengaturan" });
  const dialogBox = await dialog.boundingBox();
  const panelBox = await dialog.getByRole("tabpanel").boundingBox();
  expect(dialogBox).not.toBeNull();
  expect(panelBox?.y).toBe(dialogBox?.y);
  await expect(tabs.getByRole("tab", { name: "Tema aplikasi" })).toHaveAttribute("aria-selected", "true");
  await expect(dialog).toContainText(/bukan tampilan dokumen yang dicetak|Isi halaman dan dokumen tetap sama/);

  await tabs.getByRole("tab", { name: "Akun" }).click();
  await page.keyboard.press("ArrowRight");
  await expect(tabs.getByRole("tab", { name: "Data" })).toHaveAttribute("aria-selected", "true");
  await expect(dialog).toContainText("Ekspor mengunduh SOP yang sedang dibuka");
  await expect(dialog).toContainText("Impor mempertahankan nomor dokumen");

  await tabs.getByRole("tab", { name: "Pintasan" }).click();
  await expect(dialog).toContainText("Gunakan pintasan ini saat fokus tidak sedang berada di kolom isian");
  await expect(dialog).toContainText("Tambah langkah di bawahnya");
  await expect(dialog.getByRole("button", { name: "Panduan", exact: true })).toBeVisible();
});

test("blok pengguna di sidebar langsung membuka Pengaturan, lalu mengakhiri sesi", async ({ page }) => {
  await masuk(page);
  await tutupPanduanBilaAda(page);
  await bukaPengaturan(page);

  const dialog = page.getByRole("dialog", { name: "Pengaturan" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("tab", { name: "Akun" }).click();
  await dialog.getByRole("button", { name: "Keluar dari akun" }).click();
  // salah pencet: Batal dan Esc hanya menutup konfirmasi, sesi tetap ada
  const tanya = page.getByRole("dialog", { name: "Keluar dari akun?" });
  await tanya.getByRole("button", { name: "Batal" }).click();
  await expect(tanya).toBeHidden();
  await dialog.getByRole("button", { name: "Keluar dari akun" }).click();
  await page.keyboard.press("Escape");
  await expect(tanya).toBeHidden();
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(/\/editor\//);
  await dialog.getByRole("button", { name: "Keluar dari akun" }).click();
  await tanya.getByRole("button", { name: "Ya, keluar" }).click();
  await expect(page).toHaveURL(/\/masuk$/);
});
