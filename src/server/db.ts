import { Pool } from "pg";
import { applySchema } from "../../database/schema.mjs";

declare global {
  var flowforgePgPool: Pool | undefined;
  var flowforgeSchemaReady: Promise<void> | undefined;
}

export function getPool(): Pool {
  if (globalThis.flowforgePgPool) return globalThis.flowforgePgPool;

  const { DATABASE_URL } = process.env;
  if (!DATABASE_URL) throw new Error("DATABASE_URL belum diatur. Isi di .env.local (lokal) atau Environment Variables (Vercel).");

  /* Di Vercel tiap instance punya pool sendiri, jadi dibuat kecil. Pakai connection string "pooled" dari Neon. */
  const pool = new Pool({ connectionString: DATABASE_URL, max: 5, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 15_000 });
  /* koneksi menganggur yang diputus server (Neon tidur) tidak boleh mematikan proses */
  pool.on("error", (error) => console.error(error));
  globalThis.flowforgePgPool = pool;
  return pool;
}

export async function ensureSchema(): Promise<void> {
  if (!globalThis.flowforgeSchemaReady) {
    globalThis.flowforgeSchemaReady = (async () => {
      const client = await getPool().connect();
      try {
        await applySchema(client);
      } finally {
        client.release();
      }
    })().catch((error: unknown) => {
      globalThis.flowforgeSchemaReady = undefined;
      throw error;
    });
  }
  await globalThis.flowforgeSchemaReady;
}
