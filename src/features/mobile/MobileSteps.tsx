"use client";

import { useEffect, useRef, useState } from "react";
import ConfirmDialog from "../editor/ConfirmDialog";
import { IconChevron, IconClose } from "../editor/icons";
import { showToast } from "../editor/toast";
import * as ops from "@/domain/ops";
import { STEP_TYPES, STEP_TYPE_LABEL, type Sop, type StepType } from "@/domain/sop";
import { truncate } from "@/domain/text";
import { useSopStore } from "@/store/sopStore";
import type { CommentEntry } from "@/store/workspace";

const MUTU = [["completeness", "Kelengkapan"], ["output", "Output"], ["note", "Keterangan"]] as const;

/** Lembar layar penuh berbasis <dialog>: fokus terkurung dan Esc menutup. */
function Sheet({ open, title, action, onClose, children }: { open: boolean; title: string; action: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} aria-label={title} onClose={(e) => { if (e.target === e.currentTarget) onClose(); }} className="no-print m-0 h-dvh max-h-none w-full max-w-none bg-surface p-0 text-ink">
      {open && (
        <div className="flex h-full flex-col">
          <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-2">
            <h2 className="text-lg font-semibold">{title}</h2>
            <button type="button" className="btn btn-primary min-h-11" onClick={onClose}>{action}</button>
          </header>
          <div className="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4">{children}</div>
        </div>
      )}
    </dialog>
  );
}

/** Daftar langkah di HP: satu kartu per langkah, diubah satu per satu di lembar layar penuh. */
export default function MobileSteps({ sop, selectedId, onSelect, comments, onOpenComments }: {
  sop: Sop;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  comments: CommentEntry[];
  onOpenComments: (target: string) => void;
}) {
  const apply = useSopStore((s) => s.apply);
  const [actorsOpen, setActorsOpen] = useState(false);
  const [confirmActor, setConfirmActor] = useState<string | null>(null);

  const index = sop.steps.findIndex((s) => s.id === selectedId);
  const step = index >= 0 ? sop.steps[index] : null;
  const actorName = (id: string) => sop.actors.find((a) => a.id === id)?.name || "Pelaksana belum diisi";
  const numberOf = (id: string) => sop.steps.findIndex((s) => s.id === id) + 1;
  const targets = sop.steps.filter((s) => s.id !== step?.id).map((s) => ({ id: s.id, label: `${numberOf(s.id)}. ${truncate(s.text || STEP_TYPE_LABEL[s.type], 36)}` }));

  const undoToast = (text: string) => showToast({ text, actionLabel: "Urungkan", onAction: () => useSopStore.temporal.getState().undo() });
  const insert = (afterId: string | null, type: StepType) => {
    const cur = useSopStore.getState().sop;
    if (!cur) return;
    const r = ops.addStep(cur, afterId, type);
    apply(() => r.sop);
    onSelect(r.id);
  };
  /* sisipkan sebelum "Selesai" terakhir, bukan sesudahnya */
  const append = () => {
    const last = [...sop.steps].reverse().find((s) => s.type !== "end");
    insert(last?.id ?? sop.steps.at(-1)?.id ?? null, "process");
  };
  const removeActor = (id: string) => {
    setConfirmActor(null);
    apply((c) => ops.removeActor(c, id));
  };

  const patch = (p: Parameters<typeof ops.updateStep>[2]) => step && apply((cur) => ops.updateStep(cur, step.id, p));

  const targetSelect = (id: string, label: string, value: string, onChange: (v: string) => void) => (
    <label className="grid gap-1 text-sm font-semibold" htmlFor={id}>
      {label}
      <select id={id} className="field min-h-11 font-normal" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Belum dipilih</option>
        {targets.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
      </select>
    </label>
  );

  return (
    <section aria-label="Langkah SOP" className="grid gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm">{sop.actors.length} pelaksana</p>
        <button type="button" className="btn min-h-11" onClick={() => setActorsOpen(true)}>Atur pelaksana</button>
      </div>

      <ol aria-label="Daftar langkah" className="grid gap-2">
        {sop.steps.map((s, i) => {
          const count = comments.filter((c) => c.target === `Langkah ${i + 1}`).length;
          return (
            <li key={s.id} id={`step-${s.id}`} className="flex items-stretch rounded-lg border border-line bg-surface">
              <button type="button" className="flex min-h-16 min-w-0 flex-1 items-center gap-3 px-3 py-2 text-left" onClick={() => onSelect(s.id)}>
                <span className="w-6 shrink-0 text-center font-semibold">{i + 1}</span>
                <span className="grid min-w-0 flex-1 gap-0.5 break-words">
                  <span className="font-semibold">{s.text || (s.type === "start" ? "Mulai" : s.type === "end" ? "Selesai" : "Uraian belum diisi")}</span>
                  <span className="text-xs text-muted">{[STEP_TYPE_LABEL[s.type], actorName(s.actorId), s.duration].filter(Boolean).join(" · ")}</span>
                </span>
                <IconChevron dir="right" />
              </button>
              {count > 0 && (
                <button type="button" className="min-h-11 shrink-0 border-l border-line px-3 text-xs font-semibold text-action" aria-label={`${count} komentar di langkah ${i + 1}`} onClick={() => onOpenComments(`Langkah ${i + 1}`)}>
                  {count} komentar
                </button>
              )}
            </li>
          );
        })}
      </ol>
      <button type="button" className="btn min-h-12 border-dashed" onClick={append}>+ Tambah langkah</button>

      <Sheet open={!!step} title={`Langkah ${index + 1}`} action="Selesai" onClose={() => onSelect(null)}>
        {step && (
          <>
            <label className="grid gap-1 text-sm font-semibold" htmlFor={`text-${step.id}`}>
              Uraian kegiatan
              <textarea id={`text-${step.id}`} className="field font-normal" rows={3} value={step.text} onChange={(e) => patch({ text: e.target.value })} />
            </label>
            <label className="grid gap-1 text-sm font-semibold" htmlFor={`type-${step.id}`}>
              Jenis langkah
              <select id={`type-${step.id}`} className="field min-h-11 font-normal" value={step.type} onChange={(e) => apply((cur) => ops.changeStepType(cur, step.id, e.target.value as StepType))}>
                {STEP_TYPES.map((t) => <option key={t} value={t}>{STEP_TYPE_LABEL[t]}</option>)}
              </select>
            </label>
            <label className="grid gap-1 text-sm font-semibold" htmlFor={`actor-${step.id}`}>
              Pelaksana
              <select id={`actor-${step.id}`} className="field min-h-11 font-normal" value={step.actorId} onChange={(e) => patch({ actorId: e.target.value })}>
                {sop.actors.map((a, i) => <option key={a.id} value={a.id}>{a.name || `Lajur ${i + 1}`}</option>)}
              </select>
            </label>
            {(step.type === "process" || step.type === "decision") && (
              <label className="grid gap-1 text-sm font-semibold" htmlFor={`duration-${step.id}`}>
                Waktu (wajib)
                <input id={`duration-${step.id}`} className="field min-h-11 font-normal" placeholder="mis. 5 menit" value={step.duration ?? ""} onChange={(e) => patch({ duration: e.target.value })} />
              </label>
            )}
            {step.type !== "start" && step.type !== "end" && (
              <label className="grid gap-1 text-sm font-semibold" htmlFor={`label-${step.id}`}>
                Teks pada simbol (singkat)
                <input id={`label-${step.id}`} className="field min-h-11 font-normal" maxLength={40} placeholder="Kosong = memakai uraian" value={step.label ?? ""} onChange={(e) => patch({ label: e.target.value })} />
              </label>
            )}
            {step.type === "decision" ? (
              <fieldset className="grid gap-3 rounded-lg border border-line p-3">
                <legend className="px-1 text-sm font-semibold">Cabang keputusan</legend>
                {step.next.map((b, i) => (
                  <div key={i} className="grid gap-2 border-b border-line pb-3">
                    <div className="flex items-end gap-2">
                      <label className="grid min-w-0 flex-1 gap-1 text-sm font-semibold" htmlFor={`bl-${i}`}>
                        Label cabang {i + 1}
                        <input id={`bl-${i}`} className="field min-h-11 font-normal" placeholder="Ya / Tidak" value={b.label ?? ""} onChange={(e) => apply((cur) => ops.setBranch(cur, step.id, i, { label: e.target.value }))} />
                      </label>
                      <button type="button" className="btn btn-icon btn-danger min-h-11 w-11" aria-label={`Hapus cabang ${i + 1}`} disabled={step.next.length <= 2} onClick={() => apply((cur) => ops.removeBranch(cur, step.id, i))}><IconClose /></button>
                    </div>
                    {targetSelect(`bt-${i}`, `Cabang ${i + 1} lanjut ke`, b.to, (v) => apply((cur) => ops.setBranch(cur, step.id, i, { to: v })))}
                  </div>
                ))}
                <button type="button" className="btn min-h-11" onClick={() => apply((cur) => ops.addBranch(cur, step.id))}>Tambah cabang</button>
              </fieldset>
            ) : step.type !== "end" ? (
              targetSelect(`next-${step.id}`, "Lanjut ke", step.next[0]?.to ?? "", (v) => apply((cur) => ops.setNext(cur, step.id, v)))
            ) : null}

            {MUTU.map(([k, label]) => (
              <label key={k} className="grid gap-1 text-sm font-semibold" htmlFor={`${k}-${step.id}`}>
                {label}
                <input id={`${k}-${step.id}`} className="field min-h-11 font-normal" value={step[k] ?? ""} onChange={(e) => patch({ [k]: e.target.value })} />
              </label>
            ))}
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input type="checkbox" className="size-5" checked={step.controlPoint ?? false} onChange={(e) => patch({ controlPoint: e.target.checked })} />
              Titik kontrol (pemeriksaan atau persetujuan)
            </label>
            {sop.relatedDocs.length > 0 && (
              <fieldset className="grid">
                <legend className="text-sm font-semibold">Dokumen terkait</legend>
                {sop.relatedDocs.map((doc) => (
                  <label key={doc.id} className="flex min-h-11 items-center gap-2 text-sm">
                    <input type="checkbox" className="size-5" checked={(step.relatedDocIds ?? []).includes(doc.id)}
                      onChange={(e) => patch({ relatedDocIds: e.target.checked ? [...(step.relatedDocIds ?? []), doc.id] : (step.relatedDocIds ?? []).filter((x) => x !== doc.id) })} />
                    {doc.name || "Tanpa nama"}
                  </label>
                ))}
              </fieldset>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="btn min-h-11" disabled={!ops.canMoveStep(sop, step.id, -1)} onClick={() => apply((c) => ops.moveStep(c, step.id, -1))}>Naikkan</button>
              <button type="button" className="btn min-h-11" disabled={!ops.canMoveStep(sop, step.id, 1)} onClick={() => apply((c) => ops.moveStep(c, step.id, 1))}>Turunkan</button>
              <p className="col-span-2 text-xs text-muted">Urutan bisa ditukar antar-langkah Proses atau Dokumen yang tersambung lurus. Untuk cabang, atur lewat &ldquo;Lanjut ke&rdquo;.</p>
              <button type="button" className="btn min-h-11" disabled={step.type === "end"} onClick={() => insert(step.id, "process")}>Sisipkan sesudahnya</button>
              <button type="button" className="btn min-h-11" onClick={() => { const r = ops.duplicateStep(sop, step.id); apply(() => r.sop); onSelect(r.id); }}>Duplikat</button>
              <button type="button" className="btn btn-danger col-span-2 min-h-11" onClick={() => { const n = index + 1; apply((c) => ops.removeStep(c, step.id)); onSelect(null); undoToast(`Langkah ${n} dihapus.`); }}>Hapus langkah</button>
            </div>
          </>
        )}
      </Sheet>

      <Sheet open={actorsOpen} title="Pelaksana" action="Selesai" onClose={() => setActorsOpen(false)}>
        <p className="text-sm text-muted">Satu pelaksana menjadi satu lajur flowchart, dari kiri ke kanan.</p>
        <ul className="grid gap-3">
          {sop.actors.map((a, i) => (
            <li key={a.id} className="flex items-end gap-1.5">
              <label className="grid min-w-0 flex-1 gap-1 text-sm font-semibold" htmlFor={`actor-name-${a.id}`}>
                Lajur {i + 1}
                <input id={`actor-name-${a.id}`} className="field min-h-11 font-normal" value={a.name} onChange={(e) => apply((s) => ops.renameActor(s, a.id, e.target.value))} />
              </label>
              <button type="button" className="btn btn-icon min-h-11 w-11" aria-label={`Naikkan lajur ${a.name || i + 1}`} disabled={i === 0} onClick={() => apply((s) => ops.moveActor(s, a.id, -1))}>↑</button>
              <button type="button" className="btn btn-icon min-h-11 w-11" aria-label={`Turunkan lajur ${a.name || i + 1}`} disabled={i === sop.actors.length - 1} onClick={() => apply((s) => ops.moveActor(s, a.id, 1))}>↓</button>
              <button type="button" className="btn btn-icon btn-danger min-h-11 w-11" aria-label={`Hapus pelaksana ${a.name || i + 1}`} disabled={sop.actors.length <= 1}
                onClick={() => (sop.steps.some((s) => s.actorId === a.id) ? setConfirmActor(a.id) : removeActor(a.id))}><IconClose /></button>
            </li>
          ))}
        </ul>
        <button type="button" className="btn min-h-11" onClick={() => apply(ops.addActor)}>Tambah pelaksana</button>
        {/* dialog konfirmasi harus berada di dalam lembar agar tampil di atasnya */}
        <ConfirmDialog
          open={confirmActor !== null}
          title={`Hapus pelaksana “${sop.actors.find((a) => a.id === confirmActor)?.name || "tanpa nama"}”?`}
          confirmLabel="Hapus pelaksana"
          onConfirm={() => confirmActor && removeActor(confirmActor)}
          onCancel={() => setConfirmActor(null)}
        >
          Pelaksana ini dipakai di {sop.steps.filter((s) => s.actorId === confirmActor).length} langkah. Langkah tersebut dipindah ke lajur sebelahnya.
        </ConfirmDialog>
      </Sheet>
    </section>
  );
}
