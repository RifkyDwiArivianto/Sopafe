import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { seedDemo } from "../../../../../database/demo-seed.mjs";
import { ensureSchema, getPool } from "@/server/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Dipanggil Vercel Cron (lihat vercel.json): mengembalikan data demo publik seperti semula. */
export async function GET(request: Request) {
  /* Di luar deploy demo, alamat ini dianggap tidak ada: menghapus seluruh isi workspace tidak boleh mungkin terjadi di sana. */
  if (process.env.NEXT_PUBLIC_DEMO !== "1") return new NextResponse(null, { status: 404 });
  const secret = process.env.CRON_SECRET;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const wanted = Buffer.from(`Bearer ${secret}`);
  if (!secret || given.length !== wanted.length || !timingSafeEqual(given, wanted)) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });

  await ensureSchema();
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const { documents } = await seedDemo(client);
    await client.query("COMMIT");
    return NextResponse.json({ ok: true, documents });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error(error);
    return NextResponse.json({ error: "Reset demo gagal." }, { status: 500 });
  } finally {
    client.release();
  }
}
