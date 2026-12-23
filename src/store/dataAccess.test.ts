import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { accountById, type Account } from "@/domain/accounts";
import { ApiError, dataAccess, isRetryableSaveError, onServerAdjusted, SessionExpiredError, TransientError } from "./dataAccess";
import { emptyWorkspace } from "./workspace";

const rina = accountById("u-rina") as Account;
const reply = (status: number, body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status }));

let calls: string[];
function stubFetch(handler: (url: string) => Promise<Response>) {
  vi.stubGlobal("fetch", vi.fn((url: string) => { calls.push(url); return handler(url); }));
}

beforeEach(async () => {
  calls = [];
  stubFetch(() => reply(200, { workspace: emptyWorkspace(), revision: 1 }));
  await dataAccess.loadWorkspace(rina);
  calls = [];
});
afterEach(() => vi.unstubAllGlobals());

describe("pullRemote()", () => {
  it("hasil yang tidak dipakai (canApply false) tidak memajukan revisi: penarikan berikutnya tetap dari revisi lama", async () => {
    stubFetch(() => reply(200, { workspace: emptyWorkspace(), revision: 2 }));
    expect(await dataAccess.pullRemote(emptyWorkspace(), () => false)).toBeNull();
    expect(await dataAccess.pullRemote(emptyWorkspace(), () => false)).toBeNull();
    expect(calls).toEqual(["/api/workspace?since=1", "/api/workspace?since=1"]);
  });

  it("hasil yang dipakai memajukan revisi", async () => {
    stubFetch(() => reply(200, { workspace: emptyWorkspace(), revision: 2 }));
    expect(await dataAccess.pullRemote(emptyWorkspace(), () => true)).not.toBeNull();
    stubFetch(() => reply(200, { unchanged: true, revision: 2 }));
    expect(await dataAccess.pullRemote(emptyWorkspace(), () => true)).toBeNull();
    expect(calls.at(-1)).toBe("/api/workspace?since=2");
  });

  it("sesi habis (401) dilempar sebagai SessionExpiredError", async () => {
    stubFetch(() => reply(401, { error: "Sesi berakhir. Silakan masuk lagi." }));
    await expect(dataAccess.pullRemote(emptyWorkspace(), () => true)).rejects.toBeInstanceOf(SessionExpiredError);
  });
});

describe("saveWorkspace() bila server mengubah nomor SOP", () => {
  it("memberi tahu pendengar dan penarikan berikutnya mengambil keadaan penuh walau revisi tampak sama", async () => {
    const heard = vi.fn();
    const stop = onServerAdjusted(heard);
    const changed = { ...emptyWorkspace(), counters: { "SEK/2026": 1 } };
    let n = 0; // panggilan pertama = PUT simpan, berikutnya = GET tarik
    stubFetch(() => (n++ === 0 ? reply(200, { revision: 2, adjusted: true }) : reply(200, { workspace: emptyWorkspace(), revision: 2 })));
    await dataAccess.saveWorkspace(changed);
    expect(heard).toHaveBeenCalledTimes(1);
    calls = [];
    expect(await dataAccess.pullRemote(changed, () => true)).not.toBeNull();
    expect(calls).toEqual(["/api/workspace"]); // tanpa ?since=
    stubFetch(() => reply(200, { unchanged: true, revision: 2 }));
    await dataAccess.pullRemote(changed, () => true);
    expect(calls.at(-1)).toBe("/api/workspace?since=2");
    stop();
  });

  it("simpan biasa (tanpa penyesuaian) tidak memicu penarikan paksa", async () => {
    const heard = vi.fn();
    const stop = onServerAdjusted(heard);
    stubFetch(() => reply(200, { revision: 2 }));
    await dataAccess.saveWorkspace({ ...emptyWorkspace(), counters: { "SEK/2026": 1 } });
    expect(heard).not.toHaveBeenCalled();
    stop();
  });
});

describe("saveWorkspace() bila gagal", () => {
  const changed = { ...emptyWorkspace(), counters: { "GAGAL/2026": 1 } };

  it("jaringan putus dilempar sebagai TransientError berpesan Indonesia dan layak dicoba lagi", async () => {
    stubFetch(() => Promise.reject(new TypeError("Failed to fetch")));
    const error = await dataAccess.saveWorkspace(changed).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(TransientError);
    expect((error as Error).message).toContain("Tidak bisa menghubungi server");
    expect(isRetryableSaveError(error)).toBe(true);
  });

  it("database mati (503) layak dicoba lagi", async () => {
    stubFetch(() => reply(503, { error: "Database tidak bisa diakses." }));
    const error = await dataAccess.saveWorkspace(changed).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(503);
    expect(isRetryableSaveError(error)).toBe(true);
  });

  it("data tidak valid (400) dan tanpa hak (403) tidak dicoba ulang", async () => {
    stubFetch(() => reply(400, { error: "Data workspace tidak valid." }));
    expect(isRetryableSaveError(await dataAccess.saveWorkspace(changed).catch((e: unknown) => e))).toBe(false);
    stubFetch(() => reply(403, { error: "Tidak punya hak." }));
    expect(isRetryableSaveError(await dataAccess.saveWorkspace(changed).catch((e: unknown) => e))).toBe(false);
  });

  it("sesi habis (401) layak dicoba lagi, karena bisa pulih setelah masuk lagi di tab lain", async () => {
    stubFetch(() => reply(401, { error: "Sesi berakhir. Silakan masuk lagi." }));
    const error = await dataAccess.saveWorkspace(changed).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(SessionExpiredError);
    expect(isRetryableSaveError(error)).toBe(true);
  });

  it("tiga bentrok revisi berturut-turut menjadi TransientError, bukan galat biasa", async () => {
    stubFetch(() => reply(409, { workspace: { ...emptyWorkspace(), counters: { "LAIN/2026": 1 } }, revision: 9 }));
    const error = await dataAccess.saveWorkspace(changed).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(TransientError);
    expect(isRetryableSaveError(error)).toBe(true);
  });
});
