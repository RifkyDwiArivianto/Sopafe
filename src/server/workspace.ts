import { ensureSchema, getPool } from "./db";

interface Row { workspace_json: string; revision: number }

export async function readWorkspace(): Promise<{ workspace: unknown; revision: number }> {
  await ensureSchema();
  const { rows } = await getPool().query<Row>("SELECT workspace_json, revision FROM workspace_state WHERE singleton_id = 1");
  return rows[0] ? { workspace: JSON.parse(rows[0].workspace_json), revision: rows[0].revision } : { workspace: null, revision: 0 };
}

/** Hanya nomor revisi (0 = belum ada). Dipakai penarikan berkala agar tidak membaca dan mem-parse seluruh workspace. */
export async function readRevision(): Promise<number> {
  await ensureSchema();
  const { rows } = await getPool().query<Pick<Row, "revision">>("SELECT revision FROM workspace_state WHERE singleton_id = 1");
  return rows[0]?.revision ?? 0;
}

/** false = revisi sudah berubah (ada penyimpanan lain lebih dulu). */
export async function writeWorkspace(json: string, baseRevision: number): Promise<boolean> {
  await ensureSchema();
  if (baseRevision === 0) {
    const r = await getPool().query("INSERT INTO workspace_state (singleton_id, workspace_json, revision) VALUES (1, $1, 1) ON CONFLICT (singleton_id) DO NOTHING", [json]);
    return r.rowCount === 1;
  }
  const r = await getPool().query(
    "UPDATE workspace_state SET workspace_json = $1, revision = revision + 1, updated_at = CURRENT_TIMESTAMP WHERE singleton_id = 1 AND revision = $2",
    [json, baseRevision],
  );
  return r.rowCount === 1;
}
