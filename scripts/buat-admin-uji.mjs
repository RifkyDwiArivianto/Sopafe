import { randomBytes, scryptSync } from "node:crypto";
import pg from "pg";

/**
 * Membuat satu akun admin KHUSUS UJI untuk `npm run test:integration` (lihat integration/README.md).
 * Jalankan setelah scripts/seed-demo.mjs (yang membuat tabelnya). Hanya untuk database uji, bukan untuk produksi.
 * Email dan kata sandi di bawah harus sama dengan konstanta ADMIN di integration/api.itest.ts.
 */
/* Pengaman: skrip ini membuat akun dengan kata sandi yang tertulis di repositori publik. Hanya untuk demo/uji. */
if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_SEED !== "1") {
  console.error("Ditolak: skrip ini hanya untuk database demo/uji. Set ALLOW_DEMO_SEED=1 bila memang disengaja (mis. deploy demo publik).");
  process.exit(1);
}

const EMAIL = "admin@uji.id";
const PASSWORD = "AdminUji-2026-xyz!!";

const { DATABASE_URL } = process.env;
if (!DATABASE_URL) {
  console.error("DATABASE_URL harus diisi (lewat environment atau .env.local).");
  process.exit(1);
}

const salt = randomBytes(16).toString("hex");
const hash = `scrypt$${salt}$${scryptSync(PASSWORD, salt, 64).toString("hex")}`;

const conn = new pg.Client({ connectionString: DATABASE_URL });
await conn.connect();
try {
  await conn.query(
    "INSERT INTO users (id, name, email, title, role, department_id, password_hash, is_admin) VALUES ('u_admin_uji', 'Admin Uji', $1, 'Administrator Uji', 'kepala-divisi', NULL, $2, TRUE) ON CONFLICT (id) DO UPDATE SET password_hash = EXCLUDED.password_hash, is_admin = TRUE, is_active = TRUE",
    [EMAIL, hash],
  );
  console.log(`Akun admin uji siap: ${EMAIL}`);
} finally {
  await conn.end();
}
