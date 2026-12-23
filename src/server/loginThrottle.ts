/**
 * Pembatas percobaan masuk. Disimpan di database, karena di Vercel tiap instance punya memori sendiri.
 * Setelah MAX_FAILURES gagal dalam WINDOW_MS, email itu dikunci sampai jendela habis.
 */
import { ensureSchema, getPool } from "./db";

export const MAX_FAILURES = 5;
export const WINDOW_MS = 10 * 60 * 1000;

export interface Entry { failures: number; firstAt: number }

export interface AttemptStore {
  get(key: string): Promise<Entry | undefined>;
  /** Menambah satu kegagalan secara atomik; jendela yang sudah habis dimulai lagi dari 1. */
  fail(key: string, now: number): Promise<void>;
  clear(key: string): Promise<void>;
}

const databaseStore: AttemptStore = {
  async get(key) {
    await ensureSchema();
    const { rows } = await getPool().query<{ failures: number; first_at: string }>("SELECT failures, first_at FROM login_attempts WHERE email = $1", [key]);
    return rows[0] ? { failures: rows[0].failures, firstAt: Number(rows[0].first_at) } : undefined;
  },
  async fail(key, now) {
    await ensureSchema();
    await getPool().query(
      `INSERT INTO login_attempts AS a (email, failures, first_at) VALUES ($1, 1, $2)
       ON CONFLICT (email) DO UPDATE SET
         failures = CASE WHEN a.first_at <= $3 THEN 1 ELSE a.failures + 1 END,
         first_at = CASE WHEN a.first_at <= $3 THEN $2 ELSE a.first_at END`,
      [key, now, now - WINDOW_MS],
    );
  },
  async clear(key) {
    await ensureSchema();
    await getPool().query("DELETE FROM login_attempts WHERE email = $1", [key]);
  },
};

/* email dipotong agar isian raksasa tidak menumpuk di database */
const keyOf = (email: string) => email.trim().toLowerCase().slice(0, 254);

/** Sisa detik terkunci, atau 0 bila boleh mencoba. */
export async function lockedSeconds(email: string, now = Date.now(), store = databaseStore): Promise<number> {
  const entry = await store.get(keyOf(email));
  if (!entry || now - entry.firstAt >= WINDOW_MS) return 0;
  return entry.failures >= MAX_FAILURES ? Math.ceil((entry.firstAt + WINDOW_MS - now) / 1000) : 0;
}

export async function recordFailure(email: string, now = Date.now(), store = databaseStore): Promise<void> {
  await store.fail(keyOf(email), now);
}

export async function recordSuccess(email: string, store = databaseStore): Promise<void> {
  await store.clear(keyOf(email));
}
