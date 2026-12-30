"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { canCreateSop, type Account } from "@/domain/accounts";
import { DOC_STATUS_LABEL } from "@/domain/sop";
import { awaitingDecision, publishedSopOf, visibleDocs } from "@/store/access";
import { createBlankSopId } from "@/store/persistence";
import { useSession } from "@/store/useSession";
import type { DocRecord, WorkspaceState } from "@/store/workspace";

/** Halaman awal di HP: daftar SOP, yang menunggu keputusan akun ini di atas. */
export default function MobileHome({ account, ws }: { account: Account; ws: WorkspaceState }) {
  const router = useRouter();
  const { logout } = useSession();
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const create = async () => {
    setCreating(true);
    setError(null);
    try {
      router.push(`/editor/${encodeURIComponent(await createBlankSopId())}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "SOP belum bisa dibuat. Coba lagi.");
      setCreating(false);
    }
  };
  const waiting = awaitingDecision(ws, account.id);
  const others = visibleDocs(ws, account)
    .filter((d) => !waiting.some((w) => w.id === d.id))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const section = (title: string, docs: DocRecord[], decide: boolean) =>
    docs.length > 0 && (
      <section className="mt-5">
        <h2 className="px-5 pb-1 font-sans text-sm font-semibold text-muted">{title} ({docs.length})</h2>
        <ul>
          {docs.map((doc) => {
            const sop = doc.drafts.find((d) => d.id === doc.activeDraftId)?.sop ?? publishedSopOf(doc);
            if (!sop) return null;
            return (
              <li key={doc.id} className="border-b border-line">
                <Link href={`/editor/${encodeURIComponent(doc.id)}`} className="grid min-h-16 gap-1 px-5 py-3 break-words active:bg-action-soft">
                  <span className="font-semibold">{sop.meta.title || "SOP tanpa judul"}</span>
                  <span className="text-xs text-muted">{[sop.meta.number, `v${sop.meta.version || "1.0"}`, sop.meta.unit].filter(Boolean).join(" · ")}</span>
                  <span className={`justify-self-start rounded-full px-2.5 py-0.5 text-xs font-semibold ${decide ? "bg-decision-soft text-decision" : "bg-head"}`}>
                    {DOC_STATUS_LABEL[sop.status]}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    );

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl bg-surface pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] text-ink">
      <header className="flex items-center justify-between gap-3 px-5 pt-4">
        <h1 className="font-sans text-2xl font-semibold">Daftar SOP</h1>
        <button type="button" className="btn btn-quiet min-h-11" onClick={async () => { await logout(); router.replace("/masuk"); }}>Keluar</button>
      </header>
      {canCreateSop(account) && (
        <div className="px-5 pt-3">
          <button type="button" className="btn btn-primary min-h-11 w-full" disabled={creating} onClick={create}>{creating ? "Membuat…" : "+ SOP baru"}</button>
          {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
        </div>
      )}
      {!waiting.length && !others.length && <p className="px-5 pt-5 text-sm text-muted">Belum ada SOP.</p>}
      {section("Menunggu keputusan Anda", waiting, true)}
      {section(waiting.length ? "SOP lainnya" : "Semua SOP", others, false)}
    </main>
  );
}
