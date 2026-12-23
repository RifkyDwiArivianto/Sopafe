import { beforeEach, describe, expect, it } from "vitest";
import { lockedSeconds, MAX_FAILURES, recordFailure, recordSuccess, WINDOW_MS, type AttemptStore, type Entry } from "./loginThrottle";

/* penyimpanan tiruan di memori; versi database diuji di integration/api.itest.ts */
let store: AttemptStore;
beforeEach(() => {
  const map = new Map<string, Entry>();
  store = {
    get: async (key) => map.get(key),
    fail: async (key, now) => {
      const entry = map.get(key);
      if (!entry || now - entry.firstAt >= WINDOW_MS) map.set(key, { failures: 1, firstAt: now });
      else entry.failures += 1;
    },
    clear: async (key) => void map.delete(key),
  };
});

const fail = (email: string, now: number) => recordFailure(email, now, store);
const locked = (email: string, now: number) => lockedSeconds(email, now, store);

describe("loginThrottle", () => {
  it("terkunci setelah batas gagal, tidak sebelumnya", async () => {
    for (let i = 0; i < MAX_FAILURES - 1; i++) await fail("a@x.id", 1000);
    expect(await locked("a@x.id", 1000)).toBe(0);
    await fail("a@x.id", 1000);
    expect(await locked("a@x.id", 1000)).toBeGreaterThan(0);
  });
  it("email tidak peka huruf besar dan akun lain tidak ikut terkunci", async () => {
    for (let i = 0; i < MAX_FAILURES; i++) await fail("A@x.id", 1000);
    expect(await locked("a@X.id", 1000)).toBeGreaterThan(0);
    expect(await locked("b@x.id", 1000)).toBe(0);
  });
  it("terbuka lagi setelah jendela habis, dan berhasil masuk menghapus hitungan", async () => {
    for (let i = 0; i < MAX_FAILURES; i++) await fail("a@x.id", 1000);
    expect(await locked("a@x.id", 1000 + WINDOW_MS)).toBe(0);
    await fail("b@x.id", 1000);
    await recordSuccess("b@x.id", store);
    for (let i = 0; i < MAX_FAILURES - 1; i++) await fail("b@x.id", 2000);
    expect(await locked("b@x.id", 2000)).toBe(0);
  });
});
