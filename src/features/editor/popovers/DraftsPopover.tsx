"use client";

import { useState } from "react";
import { formatRelativeDate, type DocRecord } from "@/store/workspace";


/** Riwayat versi: satu versi Berlaku, satu draf kerja, dan versi lama yang hanya bisa dilihat. */
export default function DraftsPopover({ doc, viewId, canRevise, canRevoke, onRevoke, onView, onBack, onCancelRevision, onSelectDraft, onDeleteDraft, onClose }: {
  doc: DocRecord | null;
  /** versi yang sedang dilihat (hanya baca); null = dokumen kerja */
  viewId: string | null;
  canRevise: boolean;
  canRevoke: boolean;
  onRevoke: (reason: string) => void;
  onView: (versionId: string) => void;
  onBack: () => void;
  onCancelRevision: () => void;
  onSelectDraft: (draftId: string) => void;
  onDeleteDraft: (draftId: string) => void;
  onClose: () => void;
}) {
  const [confirm, setConfirm] = useState<string | null>(null);
  const [reason, setReason] = useState<string | null>(null);
  const anchor = typeof document !== "undefined" ? Array.from(document.querySelectorAll<HTMLElement>("[data-drafts-trigger]")).find((el) => el.offsetParent)?.getBoundingClientRect() : undefined;
  if (!doc) return null;
  const current = doc.drafts.find((d) => d.id === doc.activeDraftId);
  const status = current?.sop.status;
  const effective = doc.versions.find((v) => v.sop.status === "published");
  const older = doc.versions.filter((v) => v !== effective);
  /* draf cadangan dari sebelum aturan "satu draf"; tidak dibuang otomatis */
  const extras = doc.drafts.filter((d) => d.id !== doc.activeDraftId && d.sop.status === "draft");
  const revising = status === "draft" && doc.drafts.some((d) => d.sop.status === "published");

  return (
    <div
      role="dialog"
      aria-label="Riwayat versi"
      className="pop-card max-h-[70vh] overflow-y-auto"
      style={{
        left: anchor ? Math.max(12, Math.min(anchor.right - 306, window.innerWidth - 318)) : 12,
        top: anchor ? anchor.bottom + 6 : 96,
        width: 306,
        padding: 8,
      }}
    >
      {effective && (
        <button type="button" className={`pop-row min-h-11 text-sm${viewId === effective.id || (!viewId && status === "published") ? " on" : ""}`} onClick={() => onView(effective.id)}>
          <b>Berlaku v{effective.version}</b> · {!viewId && status === "published" ? "sedang dibuka" : viewId === effective.id ? "sedang dilihat" : "Lihat / cetak"}
        </button>
      )}
      {effective && canRevoke && reason === null && (
        <button type="button" className="btn btn-danger min-h-9 text-xs" onClick={() => setReason("")}>Cabut SOP…</button>
      )}
      {effective && canRevoke && reason !== null && (
        <div className="grid gap-1.5 py-1">
          <textarea className="field text-sm" aria-label="Alasan pencabutan" placeholder="Alasan pencabutan (wajib)" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
          <div className="flex gap-1.5">
            <button type="button" className="btn btn-danger min-h-9 text-xs" disabled={!reason.trim()} onClick={() => onRevoke(reason.trim())}>Ya, cabut SOP</button>
            <button type="button" className="btn min-h-9 text-xs" onClick={() => setReason(null)}>Batal</button>
          </div>
        </div>
      )}
      {current && status !== "published" && status !== "obsolete" && (
        <button type="button" className={`pop-row min-h-11 text-sm${viewId ? "" : " on"}`} onClick={() => (viewId ? onBack() : onClose())}>
          <b>{revising ? `Draf revisi v${current.sop.meta.version || "1.0"}` : "Dokumen ini"}</b> · {viewId ? "kembali" : "sedang dibuka"}
        </button>
      )}
      {revising && canRevise && (
        <div className="flex gap-1.5 py-1">
          <button type="button" className="btn btn-danger min-h-9 text-xs" onClick={() => (confirm === "cancel" ? onCancelRevision() : setConfirm("cancel"))}>
            {confirm === "cancel" ? "Ya, buang draf revisi" : "Batalkan revisi"}
          </button>
          {confirm === "cancel" && <button type="button" className="btn min-h-9 text-xs" onClick={() => setConfirm(null)}>Tidak</button>}
        </div>
      )}
      {older.length > 0 && <div className="px-3 pt-2 text-xs text-muted">Versi sebelumnya</div>}
      {older.map((v) => (
        <button key={v.id} type="button" className={`pop-row min-h-11 text-sm${viewId === v.id ? " on" : ""}`} onClick={() => onView(v.id)}>
          v{v.version} · {v.label === "Dicabut" ? `Dicabut: ${v.note}` : formatRelativeDate(v.createdAt)}
        </button>
      ))}
      {extras.length > 0 && <div className="px-3 pt-2 text-xs text-muted">Draf lama</div>}
      {extras.map((d) => (
        <div key={d.id} className="flex items-center gap-1.5">
          <button type="button" className="pop-row min-h-11 text-sm" disabled={status !== "draft"} onClick={() => onSelectDraft(d.id)}>
            {d.name}
          </button>
          {canRevise && status === "draft" && (
            <button type="button" className="btn btn-danger min-h-9 text-xs" onClick={() => (confirm === d.id ? onDeleteDraft(d.id) : setConfirm(d.id))}>
              {confirm === d.id ? "Ya, hapus" : "Hapus"}
            </button>
          )}
        </div>
      ))}
      {!effective && older.length === 0 && <p className="px-3 py-2 text-xs text-muted">Versi tersimpan otomatis saat SOP disahkan.</p>}
    </div>
  );
}
