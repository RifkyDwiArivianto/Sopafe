"use client";

import { useSopStore } from "@/store/sopStore";
import { uid, type Sop, type SopMeta } from "@/domain/sop";
import * as ops from "@/domain/ops";
import { useState, type ReactNode } from "react";
import { ReqMark } from "./ReqMark";
import { IconCheck } from "../editor/icons";

/** Kelompok opsional dilipat; terbuka sendiri hanya bila sudah ada isinya. */
function OptionalGroup({ title, initiallyOpen, className, children }: { title: string; initiallyOpen: boolean; className?: string; children: ReactNode }) {
  const [open, setOpen] = useState(initiallyOpen);
  return (
    <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)} className={className}>
      <summary className="cursor-pointer text-xl font-semibold">{title} <span className="text-xs font-normal text-muted">Opsional</span></summary>
      <div className="mt-3 grid gap-4">{children}</div>
    </details>
  );
}

const TEXT_FIELDS: { key: Exclude<keyof SopMeta, "recordingRecords">; label: string; hint?: string }[] = [
  { key: "legalBasis", label: "Dasar hukum / acuan", hint: "Satu acuan per baris" },
  { key: "relations", label: "Keterkaitan dengan SOP lain", hint: "Nomor SOP terkait dan catatan tautan" },
  { key: "qualifications", label: "Kualifikasi pelaksana", hint: "Satu pelaksana atau kualifikasi per baris" },
  { key: "equipment", label: "Peralatan dan perlengkapan", hint: "Satu item per baris" },
  { key: "warning", label: "Peringatan", hint: "Akibat jika SOP tidak dijalankan" },
];

const REC_FIELDS = [
  ["name", "Nama rekaman"],
  ["responsible", "Penanggung jawab"],
  ["location", "Lokasi simpan"],
  ["retention", "Masa simpan"],
] as const;

/** Baris lipat di editor HP: judul, cuplikan isi, dan jumlah yang terisi. */
function Section({ title, preview, count, children }: { title: string; preview: string; count: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const filled = preview.trim() !== "";
  return (
    <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)} className="group min-w-0">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-3 py-2 [&::-webkit-details-marker]:hidden">
        <span aria-hidden className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] ${filled ? "bg-ok text-white" : "border border-dashed border-line-strong"}`}>{filled && <IconCheck />}</span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{title}</span>
          <span className="block truncate text-xs text-muted">{filled ? preview : "Belum diisi"}</span>
        </span>
        <span className="shrink-0 text-xs text-muted">{count}</span>
        <span aria-hidden className="shrink-0 text-lg text-muted transition-transform group-open:rotate-90 motion-reduce:transition-none">›</span>
      </summary>
      <div className="grid grid-cols-1 gap-3 border-t border-line px-3 py-3">{children}</div>
    </details>
  );
}

/** `compact`: hanya bagian wajib yang terbuka; sisanya jadi daftar baris lipat (editor HP). */
export default function BasisForm({ sop, readOnly = false, compact = false }: { sop: Sop; readOnly?: boolean; compact?: boolean }) {
  const apply = useSopStore((s) => s.apply);
  const setMeta = (key: keyof SopMeta, value: string) => apply((cur) => ops.updateMeta(cur, { [key]: value }));

  const textField = (field: (typeof TEXT_FIELDS)[number]) => (
    <div key={field.key}>
      <label className="label" htmlFor={`meta-${field.key}`}>{field.label}<ReqMark field={field.key} /></label>
      <textarea id={`meta-${field.key}`} className="field" rows={3} placeholder={field.hint} value={sop.meta[field.key]} readOnly={readOnly} onChange={(e) => setMeta(field.key, e.target.value)} />
    </div>
  );
  const intentFields = (
    <>
        <div>
          <label className="label" htmlFor="meta-purpose">Tujuan SOP<ReqMark field="purpose" /></label>
          <textarea id="meta-purpose" className="field" rows={3} value={sop.meta.purpose} readOnly={readOnly} onChange={(e) => setMeta("purpose", e.target.value)} />
          <p className="mt-1 text-right text-xs text-muted">{sop.meta.purpose.length} karakter · disarankan 1–3 kalimat</p>
        </div>
        <div>
          <label className="label" htmlFor="meta-scope">Ruang lingkup<ReqMark field="scope" /></label>
          <textarea id="meta-scope" className="field" rows={3} value={sop.meta.scope} readOnly={readOnly} onChange={(e) => setMeta("scope", e.target.value)} />
        </div>
    </>
  );
  const relatedList = (
    <>
          {sop.relatedDocs.length === 0 && <p className="text-sm text-muted">Belum ada dokumen terkait.</p>}
          <div className="grid gap-2">
            {sop.relatedDocs.map((doc, index) => (
              <div key={doc.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                <input className="field col-span-2" aria-label={`Nama dokumen terkait ${index + 1}`} placeholder="Nama dokumen / formulir" value={doc.name} readOnly={readOnly} onChange={(e) => apply((cur) => ({ ...cur, relatedDocs: cur.relatedDocs.map((d) => d.id === doc.id ? { ...d, name: e.target.value } : d) }))} />
                <input className="field" aria-label={`Kode dokumen terkait ${index + 1}`} placeholder="Kode" value={doc.code} readOnly={readOnly} onChange={(e) => apply((cur) => ({ ...cur, relatedDocs: cur.relatedDocs.map((d) => d.id === doc.id ? { ...d, code: e.target.value } : d) }))} />
                <button type="button" className="btn btn-danger" disabled={readOnly} aria-label={`Hapus dokumen terkait ${index + 1}`} onClick={() => apply((cur) => ({ ...cur, relatedDocs: cur.relatedDocs.filter((d) => d.id !== doc.id), steps: cur.steps.map((step) => ({ ...step, relatedDocIds: step.relatedDocIds?.filter((id) => id !== doc.id) })) }))}>Hapus</button>
              </div>
            ))}
          </div>
    </>
  );
  const recordList = (
    <>
          {sop.meta.recordingRecords.length === 0 && <p className="text-sm text-muted">Belum ada rekaman.</p>}
          <ul className="grid gap-3">
            {sop.meta.recordingRecords.map((record, index) => (
              <li key={record.id} className="grid grid-cols-1 gap-3 rounded-lg border border-line bg-surface p-3 @min-[560px]:grid-cols-2">
                {REC_FIELDS.map(([key, label]) => (
                  <div key={key} className="min-w-0">
                    <label className="label" htmlFor={`rec-${record.id}-${key}`}>{label}</label>
                    <input id={`rec-${record.id}-${key}`} className="field" value={record[key]} readOnly={readOnly} onChange={(e) => apply((cur) => ({ ...cur, meta: { ...cur.meta, recordingRecords: cur.meta.recordingRecords.map((r) => r.id === record.id ? { ...r, [key]: e.target.value } : r) } }))} />
                  </div>
                ))}
                <div className="flex items-center justify-between gap-3 @min-[560px]:col-span-2">
                  <span className="text-xs text-muted">Rekaman {index + 1}</span>
                  <button type="button" className="btn btn-danger" disabled={readOnly} aria-label={`Hapus rekaman ${index + 1}`} onClick={() => apply((cur) => ({ ...cur, meta: { ...cur.meta, recordingRecords: cur.meta.recordingRecords.filter((r) => r.id !== record.id) } }))}>Hapus</button>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted">Pencatatan yang kosong merupakan peringatan, bukan penghalang pengajuan.</p>
    </>
  );
  const termList = (
    <>
        {sop.definitions.map((definition, index) => (
          <div key={index} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 @min-[560px]:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto]">
            <input className="field" aria-label={`Istilah ${index + 1}`} placeholder="Istilah" value={definition.term} readOnly={readOnly} onChange={(e) => apply((cur) => ({ ...cur, definitions: cur.definitions.map((d, i) => i === index ? { ...d, term: e.target.value } : d) }))} />
            <input className="field col-span-2 @min-[560px]:col-span-1" aria-label={`Arti istilah ${index + 1}`} placeholder="Arti / definisi" value={definition.meaning} readOnly={readOnly} onChange={(e) => apply((cur) => ({ ...cur, definitions: cur.definitions.map((d, i) => i === index ? { ...d, meaning: e.target.value } : d) }))} />
            <button type="button" className="btn btn-danger @max-[560px]:order-2 @max-[560px]:row-start-1 @max-[560px]:col-start-2" disabled={readOnly} aria-label={`Hapus istilah ${index + 1}`} onClick={() => apply((cur) => ({ ...cur, definitions: cur.definitions.filter((_, i) => i !== index) }))}>Hapus</button>
          </div>
        ))}
    </>
  );
  const addDoc = <button type="button" className="btn" disabled={readOnly} onClick={() => apply((cur) => ({ ...cur, relatedDocs: [...cur.relatedDocs, { id: uid("rd"), name: "", code: "" }] }))}>Tambah dokumen</button>;
  const addRec = <button type="button" className="btn" disabled={readOnly} onClick={() => apply((cur) => ({ ...cur, meta: { ...cur.meta, recordingRecords: [...cur.meta.recordingRecords, { id: uid("rec"), name: "", responsible: "", location: "", retention: "" }] } }))}>Tambah rekaman</button>;
  const addTerm = <button type="button" className="btn" disabled={readOnly} onClick={() => apply((cur) => ({ ...cur, definitions: [...cur.definitions, { term: "", meaning: "" }] }))}>Tambah istilah</button>;

  if (compact) {
    const [legal, relations, ...resources] = TEXT_FIELDS;
    const values = (list: typeof TEXT_FIELDS) => list.map((f) => sop.meta[f.key].trim()).filter(Boolean);
    const acuan = values([legal, relations]);
    const sumber = values(resources);
    const names = (list: string[], total: number) => list.filter((v) => v.trim()).join(", ") || (total ? `${total} baris kosong` : "");
    return (
      <div className="grid grid-cols-1 gap-4">
        <header>
          <h2 className="text-xl font-semibold">Dasar SOP</h2>
          <p className="text-xs text-muted">Isi yang wajib dulu. Ketuk bagian lain bila diperlukan.</p>
        </header>
        <section className="grid grid-cols-1 gap-3">{intentFields}</section>
        <div className="min-w-0 divide-y divide-line rounded-lg border border-line bg-surface">
          <Section title="Acuan" preview={acuan.join(" · ")} count={`${acuan.length}/2`}>{[legal, relations].map(textField)}</Section>
          <Section title="Dokumen dan formulir terkait" preview={names(sop.relatedDocs.map((d) => d.name || d.code), sop.relatedDocs.length)} count={String(sop.relatedDocs.length)}>{relatedList}{addDoc}</Section>
          <Section title="Sumber daya dan peringatan" preview={sumber.join(" · ")} count={`${sumber.length}/3`}>{resources.map(textField)}</Section>
          <Section title="Pencatatan" preview={names(sop.meta.recordingRecords.map((r) => r.name), sop.meta.recordingRecords.length)} count={String(sop.meta.recordingRecords.length)}>{recordList}{addRec}</Section>
          <Section title="Istilah" preview={names(sop.definitions.map((d) => d.term), sop.definitions.length)} count={String(sop.definitions.length)}>{termList}{addTerm}</Section>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-[760px] grid-cols-1 content-start gap-8 @min-[900px]:max-w-[1180px] @min-[900px]:grid-cols-2 @min-[900px]:gap-x-10">
      <header className="@min-[900px]:col-span-2">
        <h2 className="text-2xl font-semibold">Dasar SOP</h2>
        <p className="text-sm text-muted">Ruang lingkup, acuan, dan sumber daya untuk menjalankan prosedur.</p>
      </header>

      <fieldset className="grid min-w-0 grid-cols-1 content-start gap-4 border-t border-ink pt-3">
        <legend className="pr-3 text-xl font-semibold">Maksud</legend>
        {intentFields}
      </fieldset>

      <fieldset className="grid min-w-0 grid-cols-1 content-start gap-4 border-t border-ink pt-3">
        <legend className="pr-3 text-xl font-semibold">Acuan</legend>
        {TEXT_FIELDS.slice(0, 2).map(textField)}
        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <div><h3 className="text-xl font-semibold">Dokumen dan formulir terkait</h3><p className="text-sm text-muted">Formulir atau SOP lain yang dipakai di prosedur ini.</p></div>
            {addDoc}
          </div>
          {relatedList}
        </div>
      </fieldset>

      <fieldset className="grid min-w-0 grid-cols-1 content-start gap-4 border-t border-ink pt-3 @min-[900px]:col-span-2">
        <legend className="pr-3 text-xl font-semibold">Pelaksanaan</legend>
        {TEXT_FIELDS.slice(2).map(textField)}
        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <div><h3 className="text-xl font-semibold">Pencatatan dan pendataan</h3><p className="text-sm text-muted">Rekaman yang dihasilkan, siapa yang menyimpan, dan berapa lama.</p></div>
            {addRec}
          </div>
          {recordList}
        </div>
      </fieldset>

      <OptionalGroup title="Istilah" initiallyOpen={sop.definitions.length > 0} className="min-w-0 border-t border-ink pt-3 @min-[900px]:col-span-2">
        <div className="mb-1 flex items-center justify-between gap-3">
          <p className="text-sm text-muted">Definisi istilah yang digunakan dalam SOP.</p>
          {addTerm}
        </div>
        {termList}
      </OptionalGroup>
    </div>
  );
}
