import { NextRequest, NextResponse } from "next/server";
import { accountFromRequest } from "@/server/auth";
import { ensureSchema, getPool } from "@/server/db";
import { guard } from "@/server/http";

export const runtime = "nodejs";
interface Row { preferences_json: string; last_sop_id: string | null; seen_json: string | null }
const unauthorized = () => NextResponse.json({ error: "Sesi berakhir. Silakan masuk lagi." }, { status: 401 });

export const GET = (request: NextRequest) =>
  guard(async () => {
    const user = await accountFromRequest(request);
    if (!user) return unauthorized();
    await ensureSchema();
    const { rows } = await getPool().query<Row>("SELECT preferences_json, last_sop_id, seen_json FROM user_preferences WHERE user_id = $1", [user.id]);
    return NextResponse.json({ preferences: rows[0] ? JSON.parse(rows[0].preferences_json) : {}, lastSopId: rows[0]?.last_sop_id ?? null, seen: rows[0]?.seen_json ? JSON.parse(rows[0].seen_json) : {} });
  });

/** Hanya bidang yang dikirim yang diubah. */
export const PUT = (request: NextRequest) =>
  guard(async () => {
    const user = await accountFromRequest(request);
    if (!user) return unauthorized();
    const body = (await request.json().catch(() => null)) as { preferences?: unknown; lastSopId?: unknown; seen?: { docId?: unknown; count?: unknown } } | null;
    if (body?.seen) {
      const { docId, count } = body.seen;
      if (typeof docId !== "string" || !docId || docId.length > 100 || !Number.isInteger(count) || (count as number) < 0 || (count as number) > 100_000) {
        return NextResponse.json({ error: "Data komentar tidak valid." }, { status: 400 });
      }
      await ensureSchema();
      /* digabung per dokumen, supaya dua perangkat tidak saling menimpa */
      await getPool().query(
        "INSERT INTO user_preferences (user_id, preferences_json, seen_json) VALUES ($1, '{}', jsonb_build_object($2::text, $3::int)::text) ON CONFLICT (user_id) DO UPDATE SET seen_json = (COALESCE(user_preferences.seen_json, '{}')::jsonb || jsonb_build_object($2::text, $3::int))::text",
        [user.id, docId, count],
      );
      return NextResponse.json({ ok: true });
    }
    const prefs = typeof body?.preferences === "object" && body.preferences ? JSON.stringify(body.preferences) : null;
    const last = typeof body?.lastSopId === "string" && body.lastSopId.length <= 100 ? body.lastSopId : null;
    if ((!prefs && !last) || (prefs?.length ?? 0) > 10_000) return NextResponse.json({ error: "Preferensi tidak valid." }, { status: 400 });
    await ensureSchema();
    await getPool().query(
      "INSERT INTO user_preferences (user_id, preferences_json, last_sop_id) VALUES ($1, COALESCE($2, '{}'), $3) ON CONFLICT (user_id) DO UPDATE SET preferences_json = COALESCE($2, user_preferences.preferences_json), last_sop_id = COALESCE($3, user_preferences.last_sop_id)",
      [user.id, prefs, last],
    );
    return NextResponse.json({ ok: true });
  });
