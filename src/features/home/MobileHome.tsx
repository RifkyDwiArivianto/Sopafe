"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { canCreateSop, type Account } from "@/domain/accounts";
import { awaitingDecision, filesRootLabel, publishedSopOf, visibleDocs, visibleRootFolderIds } from "@/store/access";
import { createBlankSopId } from "@/store/persistence";
import { useSession } from "@/store/useSession";
import type { DocRecord, WorkspaceState } from "@/store/workspace";
import ConfirmDialog from "../editor/ConfirmDialog";
import { IconChevron, IconFolder } from "../editor/icons";
import StatusBadge from "../meta/StatusBadge";

/** Halaman awal di HP: daftar SOP, yang menunggu keputusan akun ini di atas. */
export default function MobileHome({ account, ws }: { account: Account; ws: WorkspaceState }) {
  const router = useRouter();
  const { logout } = useSession();
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [query, setQuery] = useState("");
  const [folderId, setFolderId] = useState<string | null>(null);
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
  const all = visibleDocs(ws, account).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const countInFolder = (id: string): number =>
    all.filter((d) => d.folderId === id).length + ws.folders.filter((f) => f.parentId === id).reduce((n, f) => n + countInFolder(f.id), 0);
  const roots = visibleRootFolderIds(ws, account, countInFolder);
  /* hanya satu folder departemen: langsung tampilkan isinya, tanpa satu ketukan tambahan */
  const home = roots.size === 1 ? [...roots][0] : null;
  const folder = ws.folders.find((f) => f.id === (folderId ?? home)) ?? null;
  const atHome = folderId === null || folderId === home;
  const folders = ws.folders.filter((f) => (folder ? f.parentId === folder.id && countInFolder(f.id) > 0 : roots.has(f.id)));
  /* SOP yang tidak berada di folder mana pun yang tampil tetap harus bisa dijangkau dari halaman awal */
  const inRoots = (id: string | null): boolean => {
    const f = ws.folders.find((x) => x.id === id);
    return !!f && (f.parentId === null ? roots.has(f.id) : inRoots(f.parentId));
  };
  const q = query.trim().toLowerCase();
  const titleOf = (d: DocRecord) => `${d.title || "SOP tanpa judul"} ${d.number}`.toLowerCase();
  const listed = q
    ? all.filter((d) => titleOf(d).includes(q))
    : atHome
      ? all.filter((d) => ((home !== null && d.folderId === home) || !inRoots(d.folderId)) && !waiting.some((w) => w.id === d.id))
      : all.filter((d) => d.folderId === folder?.id);

  const section = (title: string, docs: DocRecord[]) =>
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
                  <StatusBadge status={sop.status} />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    );

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl bg-surface pb-[calc(6rem+env(safe-area-inset-bottom,0px))] text-ink">
      <header className="flex items-center justify-between gap-3 px-5 pt-4">
        <h1 className="font-sans text-2xl font-semibold">Daftar SOP</h1>
        <button type="button" className="-mr-2 grid size-11 place-items-center rounded-lg text-muted active:bg-action-soft" aria-label="Keluar" onClick={() => setLeaving(true)}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M9 4H5v16h4M15 8l4 4-4 4M19 12H9" />
          </svg>
        </button>
      </header>
      <div className="px-5 pt-3">
        <input type="search" className="field min-h-11 w-full" aria-label="Cari SOP" placeholder="Cari judul atau nomor SOP" value={query} onChange={(e) => setQuery(e.target.value)} />
        {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
      </div>
      {!all.length && <p className="px-5 pt-5 text-sm text-muted">Belum ada SOP.</p>}
      {q ? (
        listed.length ? section("Hasil pencarian", listed) : <p className="px-5 pt-5 text-sm text-muted">Tidak ada SOP yang cocok.</p>
      ) : (
        <>
          {atHome && section("Menunggu keputusan Anda", waiting)}
          {(!atHome || folders.length > 0) && (
            <section className="mt-5">
              {!atHome && folder && (
                <button type="button" className="flex min-h-11 items-center gap-2 px-5 text-sm font-semibold text-action" onClick={() => setFolderId(folder.parentId)}>
                  <IconChevron dir="left" size={14} /> {ws.folders.find((f) => f.id === folder.parentId)?.name ?? filesRootLabel(ws, account)}
                </button>
              )}
              <h2 className="px-5 pb-1 font-sans text-sm font-semibold text-muted">{!atHome && folder ? folder.name : "Folder"}</h2>
              <ul>
                {folders.map((f) => (
                  <li key={f.id} className="border-b border-line">
                    <button type="button" className="flex min-h-14 w-full items-center gap-3 px-5 text-left active:bg-action-soft" onClick={() => setFolderId(f.id)}>
                      <IconFolder />
                      <span className="min-w-0 flex-1 truncate font-semibold">{f.name}</span>
                      <span className="text-sm text-muted">{countInFolder(f.id)}</span>
                      <IconChevron dir="right" size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {section(!atHome ? "SOP di folder ini" : waiting.length ? "SOP lainnya" : "Semua SOP", listed)}
        </>
      )}
      {canCreateSop(account) && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 mx-auto flex max-w-3xl justify-end px-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
          <button type="button" className="btn btn-primary pointer-events-auto min-h-12 rounded-full px-5 shadow-lg" disabled={creating} onClick={create}>{creating ? "Membuat…" : "+ SOP baru"}</button>
        </div>
      )}
      <ConfirmDialog open={leaving} title="Keluar dari akun?" confirmLabel="Keluar" danger={false} onCancel={() => setLeaving(false)} onConfirm={async () => { await logout(); router.replace("/masuk"); }} />
    </main>
  );
}
