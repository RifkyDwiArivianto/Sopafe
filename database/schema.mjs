/**
 * Satu-satunya definisi skema database. Dipakai aplikasi (src/server/db.ts) dan skrip
 * (scripts/bootstrap-admin.mjs, scripts/seed-demo.mjs), supaya tidak ada salinan yang tertinggal.
 *
 * Aman dijalankan berulang kali: tabel baru dibuat lengkap, database lama hanya ditambah kolom yang belum ada.
 * Menambah kolom di masa depan: tulis di CREATE TABLE (instalasi baru) DAN di COLUMNS (database lama).
 * Tes `database/schema.test.mjs`-setara di `src/server/schema.test.ts` menjaga keduanya tetap sama.
 */

/** Urutan penting: user_preferences merujuk users. */
export const TABLES = [
  {
    name: "users",
    sql: `
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(120) NOT NULL,
        email VARCHAR(254) NOT NULL UNIQUE,
        title VARCHAR(120) NOT NULL,
        role VARCHAR(32) NOT NULL,
        department_id VARCHAR(64) NULL,
        password_hash VARCHAR(255) NOT NULL,
        is_admin BOOLEAN NOT NULL DEFAULT FALSE,
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        signature TEXT NULL,
        session_version INT NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      )`,
  },
  {
    name: "workspace_state",
    sql: `
      CREATE TABLE IF NOT EXISTS workspace_state (
        singleton_id SMALLINT PRIMARY KEY,
        workspace_json TEXT NOT NULL,
        revision INT NOT NULL DEFAULT 1,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      )`,
  },
  {
    name: "user_preferences",
    sql: `
      CREATE TABLE IF NOT EXISTS user_preferences (
        user_id VARCHAR(64) PRIMARY KEY,
        preferences_json TEXT NOT NULL,
        last_sop_id VARCHAR(100) NULL,
        seen_json TEXT NULL,
        CONSTRAINT fk_user_preferences_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )`,
  },
  {
    name: "login_attempts",
    sql: `
      CREATE TABLE IF NOT EXISTS login_attempts (
        email TEXT PRIMARY KEY,
        failures INT NOT NULL,
        first_at BIGINT NOT NULL
      )`,
  },
];

/** Kolom yang ditambahkan setelah tabelnya pertama kali dirilis: untuk database lama yang belum punya. */
export const COLUMNS = [
  { table: "user_preferences", column: "seen_json", ddl: "TEXT NULL" },
  { table: "workspace_state", column: "revision", ddl: "INT NOT NULL DEFAULT 1" },
  { table: "users", column: "signature", ddl: "TEXT NULL" },
  { table: "users", column: "session_version", ddl: "INT NOT NULL DEFAULT 0" },
];

/**
 * Kunci advisory mencegah dua instance serverless membuat tabel bersamaan (Postgres bisa gagal bila begitu).
 * Kuncinya terikat transaksi, jadi aman lewat pooler Neon.
 * @param {{ query: (sql: string) => Promise<unknown> }} db SATU koneksi pg (Client atau PoolClient), bukan Pool
 */
export async function applySchema(db) {
  await db.query("BEGIN");
  try {
    await db.query("SELECT pg_advisory_xact_lock(727274)");
    for (const table of TABLES) await db.query(table.sql);
    for (const { table, column, ddl } of COLUMNS) await db.query(`ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS ${column} ${ddl}`);
    await db.query("COMMIT");
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  }
}
