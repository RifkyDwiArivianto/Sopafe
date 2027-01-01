import { readFileSync } from "node:fs";
import pg from "pg";
import { applySchema } from "../database/schema.mjs";
import { seedDemo } from "../database/demo-seed.mjs";

/* Pengaman: skrip ini membuat akun dengan kata sandi yang tertulis di repositori publik. Hanya untuk demo/uji. */
if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_SEED !== "1") {
  console.error("Ditolak: skrip ini hanya untuk database demo/uji. Set ALLOW_DEMO_SEED=1 bila memang disengaja (mis. deploy demo publik).");
  process.exit(1);
}

function loadLocalEnv() {
  try {
    const lines = readFileSync(".env.local", "utf8").split(/\r?\n/);
    for (const line of lines) {
      const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
      if (!match || process.env[match[1]] !== undefined) continue;
      const value = match[2].replace(/^(['"])(.*)\1$/, "$2").replace(/\s+#.*$/, "");
      process.env[match[1]] = value;
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

async function main() {
  loadLocalEnv();
  const { DATABASE_URL } = process.env;
  if (!DATABASE_URL) {
    throw new Error("DATABASE_URL di .env.local belum diisi.");
  }

  const conn = new pg.Client({ connectionString: DATABASE_URL });
  await conn.connect();

  try {
    // Skema dari satu sumber yang sama dengan aplikasi (database/schema.mjs)
    await applySchema(conn);
    await conn.query("BEGIN");
    const { documents, admin } = await seedDemo(conn);
    await conn.query("COMMIT");
    console.log("Demo workspace berhasil diisi!");
    console.log("Admin aktif:", admin.email, `(${admin.name})`);
    console.log("Jumlah dokumen SOP:", documents);
  } finally {
    await conn.end();
  }
}

main().catch((error) => {
  console.error(error?.message ?? error);
  process.exit(1);
});
