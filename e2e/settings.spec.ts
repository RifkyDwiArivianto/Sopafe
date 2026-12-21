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
  await expect(dialog).toContainText("bukan tampilan dokumen yang dicetak");

  await tabs.getByRole("tab", { name: "Akun" }).click();
  await page.keyboard.press("ArrowRight");
  await expect(tabs.getByRole("tab", { name: "Data" })).toHaveAttribute("aria-selected", "true");
  await expect(dialog).toContainText("Ekspor mengunduh SOP yang sedang dibuka");
  await expect(dialog).toContainText("Impor mempertahankan nomor dokumen");

  await tabs.getByRole("tab", { name: "Pintasan" }).click();
  await expect(dialog).toContainText("Gunakan pintasan ini saat fokus tidak sedang berada di kolom isian");
  await expect(dialog).toContainText("Tambah langkah di bawahnya");
  await expect(dialog).toContainText("Pindahkan langkah ke atas atau bawah");
  await expect(dialog.getByRole("button", { name: "Buka panduan" })).toBeVisible();
});

test("menu pengguna di sidebar membuka Pengaturan dan Panduan, lalu mengakhiri sesi", async ({ page }) => {
  await masuk(page);
  await tutupPanduanBilaAda(page);
  const trigger = page.locator("#sidebar").getByRole("button", { name: "Menu pengguna" });
  await trigger.click();
  const menu = page.getByRole("group", { name: "Menu pengguna" });
  await expect(menu.getByRole("button", { name: "Pengaturan" })).toBeVisible();
  await expect(menu.getByRole("button", { name: "Panduan penggunaan" })).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();

  await trigger.click();
  await menu.getByRole("button", { name: "Keluar dari akun" }).click();
  await expect(page).toHaveURL(/\/masuk$/);
});
