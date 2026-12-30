"use client";

import { useRef } from "react";
import type { AuditEntry, AuditKind } from "@/domain/audit";

export const HISTORY_LABEL: Partial<Record<AuditKind, string>> = {
  submitted: "Mengajukan",
  withdrawn: "Menarik pengajuan",
  approved: "Menyetujui",
  rejected: "Menolak",
  published: "Mengesahkan dan menerbitkan",
  obsolete: "Mencabut",
};

/** Catatan dari field `note`; entri lama hanya menyimpan alasan penolakan atau pencabutan di teks. */
export function noteOf(entry: AuditEntry): string {
  if (entry.note) return entry.note;
  if (entry.kind === "rejected") return entry.detail.replace(/^SOP ditolak:\s*/, "");
  if (entry.kind === "obsolete") return entry.detail.replace(/^Versi \S+ dicabut:\s*/, "");
  return "";
}

/** Berapa entri yang tampil langsung; sisanya lewat "Lihat semua" agar halaman tidak memanjang. */
const SHOWN = 2;
function Entries({ entries, label }: { entries: AuditEntry[]; label: string }) {
  return (
    <ol aria-label={label} className="grid gap-3">
      {entries.map((entry) => {
        const note = noteOf(entry);
        const bad = entry.kind === "rejected" || entry.kind === "obsolete";
        return (
          <li key={entry.id} className="text-sm break-words">
            <p>
              <b>{entry.actor}</b> <span className={bad ? "font-semibold text-danger" : undefined}>{HISTORY_LABEL[entry.kind]!.toLowerCase()}</span>
            </p>
            <p className="text-xs text-muted">{new Date(entry.at).toLocaleString("id-ID")}</p>
            {note && <p className={`mt-1 whitespace-pre-wrap rounded-md p-2 ${bad ? "bg-danger-soft text-danger" : "bg-action-soft text-ink"}`}>{note}</p>}
          </li>
        );
      })}
    </ol>
  );
}

/** Pengajuan dan keputusan pada dokumen ini beserta catatan atau alasannya, terbaru di atas. */
export default function DecisionHistory({ audit, all = false }: { audit: AuditEntry[]; all?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const entries = audit.filter((e) => e.kind in HISTORY_LABEL).sort((a, b) => b.at.localeCompare(a.at));
  if (entries.length === 0) return <p className="text-sm text-muted">Belum ada pengajuan atau keputusan.</p>;
  if (all) return <Entries entries={entries} label="Riwayat keputusan" />;
  return (
    <div className="grid gap-3">
      <Entries entries={entries.slice(0, SHOWN)} label="Keputusan terbaru" />
      {entries.length > SHOWN && (
        <>
          <button type="button" className="btn min-h-9 justify-self-start text-sm" onClick={() => dialog.current?.showModal()}>Lihat semua ({entries.length})</button>
          <dialog ref={dialog} aria-label="Semua riwayat keputusan" className="m-auto max-h-[80dvh] w-[min(32rem,calc(100%-2rem))] rounded-xl bg-surface p-0 text-ink backdrop:bg-black/40">
            <header className="sticky top-0 flex items-center justify-between gap-3 border-b border-line bg-surface px-4 py-2">
              <h2 className="text-lg font-semibold">Riwayat keputusan</h2>
              <button type="button" className="btn" onClick={() => dialog.current?.close()}>Tutup</button>
            </header>
            <div className="p-4">
              <Entries entries={entries} label="Riwayat keputusan" />
            </div>
          </dialog>
        </>
      )}
    </div>
  );
}
