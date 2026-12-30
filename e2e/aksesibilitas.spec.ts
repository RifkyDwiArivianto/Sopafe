import AxeBuilder from "@axe-core/playwright";
import { bukaTab, masuk, tutupPanduan } from "./helpers";
import { expect, test, type Page } from "@playwright/test";

const VIEWPORTS = [
  { name: "HP 375px", viewport: { width: 375, height: 812 }, mobile: true },
  { name: "desktop 1280px", viewport: { width: 1280, height: 800 }, mobile: false },
];

async function startFromTemplate(page: Page, slug = "surat-desa", opsi: { panduan?: boolean } = {}) {
  await masuk(page, "Laras Wulandari", opsi);
  // template hanya bisa dipakai di layar lebar; ukuran semula dikembalikan setelah SOP dibuat
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`/template/${slug}`);
  await page.getByRole("button", { name: "Pakai template ini" }).click();
  await expect(page).toHaveURL(/\/editor\/sop_/);
  // editor dibuat di layar lebar, jadi panduan awal ikut muncul; tutup sebelum kembali ke ukuran HP
  if (size.width < 1024) await tutupPanduan(page);
  await page.setViewportSize(size);
  // HP memakai editor dengan navigasi bawah, tanpa sidebar
  await expect(page.locator("#sidebar").or(page.getByRole("navigation", { name: "Bagian SOP" }))).toBeVisible();
}

/** SOP yang sudah dicabut tidak bisa disunting siapa pun, jadi di HP selalu terbuka dalam mode baca. */
async function bukaModeBaca(page: Page) {
  await masuk(page, "Laras Wulandari");
  await page.goto("/editor/sop_demo_arsip_2025");
  await expect(page.getByRole("tablist", { name: "Cara membaca" })).toBeVisible();
}

async function noHorizontalOverflow(page: Page) {
  const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  expect(o.sw, `halaman melebar ke samping di ${page.url()}`).toBeLessThanOrEqual(o.cw);
}

for (const v of VIEWPORTS) {
  test.describe(v.name, () => {
    test.use({ viewport: v.viewport, hasTouch: v.mobile, isMobile: v.mobile });

    test("semua layar bebas pelanggaran axe (WCAG 2.1 AA) dan tidak melebar ke samping", async ({ page }) => {
      for (const path of ["/", "/template/surat-desa"]) {
        await page.goto(path);
        // "/" menampilkan layar muat dulu, lalu pindah ke /masuk; tunggu halaman akhirnya sebelum dipindai
        if (path === "/") await expect(page.getByLabel("Email")).toBeVisible();
        const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "best-practice"]).analyze();
        expect(r.violations.map((x) => x.id), path).toEqual([]);
        await noHorizontalOverflow(page);
      }
      await startFromTemplate(page);
      for (const tab of ["Prosedur", "Identitas", "Dasar SOP", "Pengesahan dan revisi", "Pratinjau dan cetak"]) {
        if (v.mobile) await page.getByRole("navigation", { name: "Bagian SOP" }).getByRole("button", { name: new RegExp(`^${tab}`) }).click();
        else await bukaTab(page, tab);
        if (tab === "Pratinjau dan cetak") await expect(page.locator("section.sop-page").first()).toBeVisible();
        const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "best-practice"]).analyze();
        expect(r.violations.map((x) => x.id), tab).toEqual([]);
        await noHorizontalOverflow(page);
        if (tab === "Pratinjau dan cetak" && !v.mobile) {
          // panel kanan, tab Tampilan
          await page.getByRole("tab", { name: "Tampilan" }).click();
          const r2 = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "best-practice"]).analyze();
          expect(r2.violations.map((x) => x.id), "Dokumen / Tampilan").toEqual([]);
          await noHorizontalOverflow(page);
        }
      }
    });
  });
}

test.describe("HP 375px", () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

  test("mode baca: tiga tab, daftar SOP, dan tanpa formulir penyuntingan", async ({ page }) => {
    await bukaModeBaca(page);
    await expect(page.locator("#sidebar")).toHaveCount(0);
    await expect(page.locator("#konten input, #konten textarea")).toHaveCount(0);
    await page.getByRole("button", { name: /^Komentar/ }).click();
    await expect(page.getByRole("button", { name: "Tutup komentar" })).toBeVisible();
    await page.keyboard.press("Escape");
    await page.getByRole("tab", { name: "Flowchart" }).click();
    await expect(page.getByRole("region", { name: /Kanvas flowchart/ })).toBeVisible();
    await noHorizontalOverflow(page);
  });
});

test.describe("HP 375px, editor", () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

  test("draf sendiri bisa disunting: tambah langkah, tukar urutan, komentar", async ({ page }) => {
    await startFromTemplate(page);
    const nav = page.getByRole("navigation", { name: "Bagian SOP" });
    await nav.getByRole("button", { name: /^Prosedur/ }).click();
    const daftar = page.getByRole("list", { name: "Daftar langkah" }).getByRole("listitem");
    const awal = await daftar.count();

    await page.getByRole("button", { name: "+ Tambah langkah" }).click();
    const lembar = page.locator("dialog[open]");
    await lembar.getByLabel("Uraian kegiatan").fill("Langkah dari HP");
    // navigasi bawah disembunyikan saat mengetik
    await expect(nav).toHaveCount(0);
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(r.violations.map((x) => x.id), "lembar langkah").toEqual([]);
    await lembar.getByRole("button", { name: "Selesai" }).click();
    await expect(daftar).toHaveCount(awal + 1);

    await page.getByRole("button", { name: /^Komentar/ }).click();
    await page.locator("dialog[open] textarea").fill("Catatan dari HP");
    await page.locator("dialog[open]").getByRole("button", { name: "Kirim" }).click();
    await page.getByRole("button", { name: "Tutup komentar" }).click();
    await expect(page.getByRole("button", { name: "Komentar (1)" })).toBeVisible();
    await noHorizontalOverflow(page);
  });
});

test.describe("keyboard", () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });
  test("tautan lewati dan panah pada tab mode baca", async ({ page }) => {
    await bukaModeBaca(page);
    await page.reload();
    await expect(page.getByRole("tab", { name: "Langkah" })).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Lewati ke konten" })).toBeFocused();
    await page.getByRole("tab", { name: "Langkah" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name: "Flowchart" })).toBeFocused();
    await expect(page.getByRole("tab", { name: "Flowchart" })).toHaveAttribute("aria-selected", "true");
  });
});

test.describe("sidebar", () => {
  test("bisa diciutkan, pilihan diingat, dan semua bagian tetap bisa dibuka", async ({ page }) => {
    await startFromTemplate(page);
    const side = page.locator("#sidebar");
    await expect(side).toHaveAttribute("data-collapsed", "false");

    await page.getByRole("button", { name: "Ciutkan sidebar" }).click();
    await expect(side).toHaveAttribute("data-collapsed", "true");
    await expect(page.getByRole("tabpanel")).toBeVisible();

    await page.reload();
    await expect(page.locator("#sidebar")).toHaveAttribute("data-collapsed", "true");
    // sidebar yang diciutkan tidak punya tombol bentangkan khusus: ikon bagian (Struktur) membukanya kembali
    await page.locator("#sidebar").getByRole("button", { name: /^Struktur/ }).click();
    await expect(page.locator("#sidebar")).toHaveAttribute("data-collapsed", "false");
  });

  test("menu halaman kerja menandai halaman aktif", async ({ page }) => {
    // di bawah 1600px halaman Prosedur memakai rail ikon tanpa menu halaman
    await page.setViewportSize({ width: 1600, height: 900 });
    await startFromTemplate(page);
    const nav = page.locator("#sidebar");
    await bukaTab(page, "Prosedur");
    await expect(nav.getByRole("button", { name: /^Prosedur/ })).toHaveAttribute("aria-current", "page");
    await bukaTab(page, "Pengesahan dan revisi");
    await expect(nav.getByRole("button", { name: /^Pengesahan dan revisi/ })).toHaveAttribute("aria-current", "page");
    await expect(nav.getByRole("button", { name: /^Prosedur/ })).not.toHaveAttribute("aria-current", "page");
  });
});

