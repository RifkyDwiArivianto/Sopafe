"use client";

import { useRef, useState, type ReactNode } from "react";
import { DOC_STATUS_LABEL, type Sop } from "@/domain/sop";
import { cx } from "@/lib/files";
import FlowchartPanel from "../flowchart/FlowchartPanel";
import type { CommentEntry } from "@/store/workspace";
import MobileComments, { EMPTY_DRAFT } from "./MobileComments";

export type ReaderTab = "langkah" | "flowchart" | "dokumen" | "komentar";
const TABS: { id: ReaderTab; label: string }[] = [
  { id: "langkah", label: "Langkah" },
  { id: "flowchart", label: "Flowchart" },
  { id: "dokumen", label: "Dokumen" },
  { id: "komentar", label: "Komentar" },
];

interface Props {
  sop: Sop;
  comments: CommentEntry[];
  onAddComment: (target: string, text: string) => void;
  onReplyComment: (commentId: string, text: string) => void;
  /** judul status; berbeda bila akun ini yang ditunggu */
  decide: "review" | "approval" | null;
  canWithdraw: boolean;
  hasSignature: boolean;
  /** keterangan di bawah judul: menunggu siapa, alasan pencabutan, penolakan */
  info: ReactNode;
  tab: ReaderTab;
  onTab: (tab: ReaderTab) => void;
  /** tombol bilah atas (daftar SOP, menu) */
  toolbar: ReactNode;
  messages: ReactNode;
  document: ReactNode;
  onDecide: (decision: "approve" | "reject", note: string) => void;
  onWithdraw: () => void;
  onPrint: () => void;
  onOpenSettings: () => void;
}

/** Tampilan HP (< 768px): SOP dibaca sebagai teks, bukan formulir. Penyuntingan belum tersedia di sini. */
export default function MobileReader(p: Props) {
  const { sop } = p;
  const dialog = useRef<HTMLDialogElement>(null);
  const [decision, setDecision] = useState<"approve" | "reject">("approve");
  const [note, setNote] = useState("");
  // disimpan di sini agar ketikan tidak hilang saat pindah tab
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const approveLabel = p.decide === "approval" ? "Setuju dan terbitkan" : "Setuju dan teruskan";
  const open = (next: "approve" | "reject") => {
    setDecision(next);
    setNote("");
    dialog.current?.showModal();
  };
  const actor = (id: string) => sop.actors.find((a) => a.id === id)?.name || "Pelaksana belum diisi";
  const stepNo = (id: string) => sop.steps.findIndex((s) => s.id === id) + 1;
  const basis = [
    ["Tujuan", sop.meta.purpose],
    ["Ruang lingkup", sop.meta.scope],
  ].filter(([, v]) => v.trim());

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col bg-surface text-ink print:block print:min-h-0 print:max-w-none">
      <a href="#konten" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:border focus:border-action focus:bg-surface focus:px-3 focus:py-2">
        Lewati ke konten
      </a>
      <header className="no-print">
        <div className="flex items-center justify-between gap-2 px-3 py-2">{p.toolbar}</div>
        {p.messages}
        <div className="grid gap-1.5 px-5 pb-4 pt-1">
          <span className={cx("justify-self-start rounded-full px-2.5 py-0.5 text-xs font-semibold", p.decide ? "bg-decision-soft text-decision" : "bg-head text-ink")}>
            {p.decide ? "Menunggu keputusan Anda" : DOC_STATUS_LABEL[sop.status]}
          </span>
          <h1 className="font-sans text-2xl font-semibold leading-tight">{sop.meta.title || "SOP tanpa judul"}</h1>
          <p className="text-xs text-muted">{[sop.meta.number, `v${sop.meta.version || "1.0"}`, sop.meta.unit].filter(Boolean).join(" · ")}</p>
          {p.info}
        </div>
      </header>
      <nav aria-label="Cara membaca SOP" className="no-print sticky top-0 z-10 border-b border-line bg-surface px-5">
        <div role="tablist" aria-label="Cara membaca" className="flex">
          {TABS.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={p.tab === t.id} className={cx("min-h-11 flex-1 border-b-[3px] text-sm font-semibold", p.tab === t.id ? "border-action text-action" : "border-transparent text-muted")} tabIndex={p.tab === t.id ? 0 : -1} id={`baca-${t.id}`} aria-controls="konten" onClick={() => p.onTab(t.id)} onKeyDown={(e) => {
              const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
              if (!step) return;
              const next = TABS[(TABS.findIndex((x) => x.id === t.id) + step + TABS.length) % TABS.length].id;
              p.onTab(next);
              document.getElementById(`baca-${next}`)?.focus();
            }}>
              {t.label}
              {t.id === "komentar" && p.comments.length > 0 && ` ${p.comments.length}`}
            </button>
          ))}
        </div>
      </nav>

      <main id="konten" tabIndex={-1} className="flex min-w-0 flex-1 flex-col outline-none">
        <div role="tabpanel" aria-labelledby={`baca-${p.tab}`} className="flex flex-1 flex-col print:block">
        {p.tab === "langkah" && (
          <div className="no-print px-5 pb-6">
            {basis.length > 0 && (
              <details className="border-b border-line">
                <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold">Tujuan dan ruang lingkup</summary>
                <dl className="grid gap-3 pb-4 text-sm">
                  {basis.map(([k, v]) => (
                    <div key={k}>
                      <dt className="text-muted">{k}</dt>
                      <dd className="whitespace-pre-line">{v}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            )}
            {sop.steps.length === 0 && <p className="py-6 text-muted">Belum ada langkah.</p>}
            <ol>
              {sop.steps.map((s, i) => (
                <li key={s.id} className="flex gap-3.5 border-b border-line py-3.5">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-action-soft text-xs font-bold text-action">{i + 1}</span>
                  <div className="grid min-w-0 flex-1 gap-1 break-words">
                    <p className="text-base font-semibold">{s.text || (s.type === "start" ? "Mulai" : s.type === "end" ? "Selesai" : "Uraian belum diisi")}</p>
                    <p className="text-sm text-muted">{[actor(s.actorId), s.duration].filter(Boolean).join(" · ")}</p>
                    {s.controlPoint && <span className="justify-self-start rounded bg-decision-soft px-1.5 text-xs font-semibold text-decision">KONTROL</span>}
                    {s.completeness && <p className="text-sm text-muted">Kelengkapan: {s.completeness}</p>}
                    {s.output && <p className="text-sm text-muted">Hasil: {s.output}</p>}
                    {s.note && <p className="text-sm text-muted">Keterangan: {s.note}</p>}
                    {s.type === "decision" && (
                      <ul className="text-sm">
                        {s.next.map((b, n) => (
                          <li key={n}>
                            {b.label || "Cabang"} → {stepNo(b.to) ? `langkah ${stepNo(b.to)}` : "belum ditentukan"}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}
        {p.tab === "flowchart" && (
          <div className="no-print p-4">
            <FlowchartPanel sop={sop} selectedId={null} onSelect={() => undefined} />
          </div>
        )}
        {p.tab === "dokumen" && (
          <div className="p-4 print:p-0">
            {(p.decide || p.canWithdraw) && (
              <button type="button" className="btn no-print mb-3 min-h-11 w-full" onClick={p.onPrint}>
                Cetak / Simpan PDF
              </button>
            )}
            {p.document}
          </div>
        )}
        {p.tab === "komentar" && (
          <MobileComments comments={p.comments} stepCount={sop.steps.length} draft={draft} onDraft={setDraft} onAdd={p.onAddComment} onReply={p.onReplyComment} />
        )}
        </div>
      </main>

      {p.tab !== "komentar" && <footer className="no-print sticky bottom-0 z-20 flex gap-2.5 border-t border-line bg-surface px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]">
        {p.decide ? (
          p.hasSignature ? (
            <>
              <button type="button" className="btn btn-danger min-h-12 flex-1" onClick={() => open("reject")}>Tolak</button>
              <button type="button" className="btn btn-primary min-h-12 flex-[2]" onClick={() => open("approve")}>{approveLabel}</button>
            </>
          ) : (
            <>
              <button type="button" className="btn btn-danger min-h-12 flex-1" onClick={() => open("reject")}>Tolak</button>
              <button type="button" className="btn btn-primary min-h-12 flex-[2]" onClick={p.onOpenSettings}>Buat tanda tangan</button>
            </>
          )
        ) : p.canWithdraw ? (
          <button type="button" className="btn min-h-12 flex-1" onClick={p.onWithdraw}>Tarik kembali pengajuan</button>
        ) : (
          <button type="button" className="btn btn-primary min-h-12 flex-1" onClick={p.onPrint}>Cetak / Simpan PDF</button>
        )}
      </footer>}

      <dialog ref={dialog} aria-labelledby="judul-keputusan" className="no-print mx-auto mb-0 mt-auto w-full max-w-3xl rounded-t-2xl bg-surface p-5 text-ink backdrop:bg-black/50">
        <div className="grid gap-3">
          <h2 id="judul-keputusan" className="text-xl font-semibold">{decision === "reject" ? "Tolak dan kembalikan ke Draf" : approveLabel}</h2>
          <label htmlFor="catatan-keputusan" className="text-sm font-semibold">{decision === "reject" ? "Alasan penolakan (wajib)" : "Catatan (opsional)"}</label>
          <textarea id="catatan-keputusan" className="field text-base" rows={4} value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="flex gap-2.5">
            <button type="button" className="btn min-h-12 flex-1" onClick={() => dialog.current?.close()}>Batal</button>
            <button
              type="button"
              className={cx("btn min-h-12 flex-[2]", decision === "reject" ? "btn-danger-solid" : "btn-primary")}
              disabled={decision === "reject" && !note.trim()}
              onClick={() => {
                dialog.current?.close();
                p.onDecide(decision, note.trim());
              }}
            >
              {decision === "reject" ? "Kirim penolakan" : approveLabel}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
