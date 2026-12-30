"use client";

import { useRef, useState } from "react";
import { isInactiveAccount, needsReviewer, type Account } from "@/domain/accounts";
import type { AuditEntry } from "@/domain/audit";
import type { Sop } from "@/domain/sop";
import { cx } from "@/lib/files";
import DecisionHistory from "../meta/DecisionHistory";

interface Props {
  sop: Sop;
  account: Account | null;
  audit: AuditEntry[];
  /** tahap yang menunggu keputusan akun ini */
  decide: "review" | "approval" | null;
  canWithdraw: boolean;
  canRevise: boolean;
  onDecide: (decision: "approve" | "reject", note: string) => void;
  onWithdraw: () => void;
  onRevise: () => void;
  onOpenSettings: () => void;
  revokedReason?: string;
}

/** Kartu di samping dokumen pada mode baca: siapa menandatangani, tindakan yang boleh, dan riwayat keputusan. */
export default function ApprovalCard(p: Props) {
  const { sop, account } = p;
  const dialog = useRef<HTMLDialogElement>(null);
  const [decision, setDecision] = useState<"approve" | "reject">("approve");
  const [note, setNote] = useState("");
  const { owner, reviewer, approver } = sop.approval;
  const s = sop.status;
  const done = s === "published" || s === "obsolete";
  const waiting = s === "review" ? reviewer : s === "approved" ? approver : undefined;
  const approveLabel = p.decide === "approval" ? "Setuju dan terbitkan" : "Setuju dan teruskan";

  const rows = [
    { label: "Disusun oleh", person: owner, signed: s !== "draft", waits: false },
    ...(needsReviewer(owner?.accountId) ? [{ label: "Diperiksa oleh", person: reviewer, signed: s === "approved" || done, waits: s === "review" }] : []),
    { label: "Disahkan oleh", person: approver, signed: done, waits: s === "approved" },
  ];
  const open = (next: "approve" | "reject") => {
    setDecision(next);
    setNote("");
    dialog.current?.showModal();
  };

  return (
    <section aria-label="Pengesahan" className="no-print grid gap-4 rounded-xl border border-line bg-surface p-4 shadow-sm">
      <h2 className="text-xl font-semibold">Pengesahan</h2>
      <ul>
        {rows.map((r) => (
          <li key={r.label} className="flex items-center justify-between gap-3 border-t border-line py-2.5">
            <div className="min-w-0">
              <p className="text-xs text-muted">{r.label}</p>
              <p className="text-sm font-semibold">{r.person?.name || "Belum ditetapkan"}{r.person?.accountId && r.person.accountId === account?.id ? " (Anda)" : ""}</p>
              <p className="text-xs text-muted">{r.person?.title}</p>
            </div>
            <span className={cx("shrink-0 text-xs font-semibold", r.signed ? "text-ok" : r.waits ? "text-decision" : "text-muted")}>
              {r.signed ? "✓ sudah" : r.waits ? "menunggu" : "belum"}
            </span>
          </li>
        ))}
      </ul>

      {waiting?.accountId && isInactiveAccount(waiting.accountId) && (
        <p className="text-sm text-muted">Akun {waiting.name} sudah nonaktif. Tahap ini diteruskan otomatis setelah admin membuat akun penggantinya.</p>
      )}
      {s === "draft" && <p className="text-sm text-muted">Anda hanya punya akses lihat untuk SOP ini.</p>}
      {s === "obsolete" && p.revokedReason && <p className="text-sm">Alasan pencabutan: {p.revokedReason}</p>}

      {p.decide && (
        <div className="grid gap-2">
          {!account?.hasSignature && (
            <p className="grid gap-2 rounded-md bg-decision-soft p-3 text-sm">
              Buat tanda tangan digital Anda dulu sebelum menyetujui. Menolak tidak memerlukannya.
              <button type="button" className="btn min-h-9 justify-self-start text-sm" onClick={p.onOpenSettings}>Buka Pengaturan</button>
            </p>
          )}
          <div className="flex gap-2">
            <button type="button" className="btn btn-danger flex-1" onClick={() => open("reject")}>Tolak</button>
            <button type="button" className="btn btn-primary flex-[2]" disabled={!account?.hasSignature} onClick={() => open("approve")}>{approveLabel}</button>
          </div>
        </div>
      )}
      {p.canWithdraw && <button type="button" className="btn" onClick={p.onWithdraw}>Tarik kembali pengajuan</button>}
      {p.canRevise && <button type="button" className="btn" onClick={p.onRevise}>+ Mulai revisi</button>}

      <div className="grid gap-2 border-t border-line pt-3">
        <h3 className="text-base font-semibold">Riwayat keputusan</h3>
        <DecisionHistory audit={p.audit} />
      </div>

      <dialog ref={dialog} aria-labelledby="judul-keputusan-baca" className="m-auto w-full max-w-md rounded-xl bg-surface p-5 text-ink backdrop:bg-black/40">
        <div className="grid gap-3">
          <h2 id="judul-keputusan-baca" className="text-lg font-semibold">{decision === "reject" ? "Tolak dan kembalikan ke Draf" : approveLabel}</h2>
          <label htmlFor="catatan-baca" className="text-sm font-semibold">{decision === "reject" ? "Alasan penolakan (wajib)" : "Catatan (opsional)"}</label>
          <textarea id="catatan-baca" className="field" rows={4} value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="flex justify-end gap-2">
            <button type="button" className="btn" onClick={() => dialog.current?.close()}>Batal</button>
            <button type="button" className={cx("btn", decision === "reject" ? "btn-danger-solid" : "btn-primary")} disabled={decision === "reject" && !note.trim()}
              onClick={() => { dialog.current?.close(); p.onDecide(decision, note.trim()); }}>
              {decision === "reject" ? "Kirim penolakan" : approveLabel}
            </button>
          </div>
        </div>
      </dialog>
    </section>
  );
}
