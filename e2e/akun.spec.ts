import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { bukaPengaturan, masuk } from "./helpers";

test("halaman masuk memakai autentikasi server dan sesi dapat diakhiri", async ({ page }) => {
  // Pengunjung tanpa sesi diarahkan ke formulir login, bukan pemilih akun simulasi di browser.
  await page.goto("/");
  await expect(page).toHaveURL(/\/masuk$/);
  await expect(page.getByRole("heading", { level: 1, name: "Masuk ke Sopafe" })).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Kata sandi")).toBeVisible();
  await expect(page.getByRole("button", { name: "Masuk", exact: true })).toBeVisible();

  const axeRes = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "best-practice"])
    .analyze();
  expect(axeRes.violations.map((x) => x.id)).toEqual([]);

  // Login memakai akun demo yang dibuat di database uji.
  await masuk(page, "Laras Wulandari");
  const sidebar = page.locator("#sidebar");
  await expect(sidebar).toContainText("Laras Wulandari");

  // Keluar dilakukan melalui pengaturan akun dan menghapus sesi server.
  await bukaPengaturan(page);
  const settings = page.getByRole("dialog", { name: "Pengaturan" });
  await settings.getByRole("tab", { name: "Akun" }).click();
  await expect(settings).toContainText("laras@nusantaramitra.example");
  await settings.getByRole("button", { name: "Keluar dari akun" }).click();
  await page.getByRole("button", { name: "Ya, keluar" }).click();
  await expect(page).toHaveURL(/\/masuk$/);
  await expect(page.getByLabel("Email")).toBeVisible();
});
