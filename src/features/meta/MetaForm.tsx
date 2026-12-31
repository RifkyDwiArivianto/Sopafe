"use client";

import { useRef, useState } from "react";
import { useSopStore } from "@/store/sopStore";
import { logoFromFile } from "@/lib/files";
import { updateMeta } from "@/domain/ops";
import { CLASSIFICATIONS, type Sop, type SopMeta } from "@/domain/sop";
import { DEPARTMENTS } from "@/domain/accounts";
import { IconLock } from "../editor/icons";
import { ReqMark } from "./ReqMark";

type Field = { key: Exclude<keyof SopMeta, "recordingRecords">; label: string; kind?: "text" | "date" | "select"; hint?: string; locked?: boolean };

/* Field selebar penuh. Field yang akan tinggal sendirian di baris terakhir (unit kerja, klasifikasi) ikut selebar penuh agar tidak ada ruang kosong di sampingnya. */
const WIDE_FIELDS: string[] = ["title", "organization", "address", "unit", "classification"];

/* Seluruh kolom tanggal membuka kalender saat diklik, bukan hanya ikon kalender di ujung kanannya. */
function openDatePicker(e: React.MouseEvent<HTMLInputElement>) {
  const input = e.currentTarget;
  if (input.readOnly || input.disabled) return;
  try {
    input.showPicker?.();
  } catch {
    /* browser tanpa showPicker atau tanpa gestur pengguna: biarkan perilaku bawaan */
  }
}

const GROUPS: { title: string; note?: string; fields: Field[] }[] = [
  {
    title: "Kop",
    fields: [
      { key: "organization", label: "Nama instansi / usaha", hint: "Contoh: Pemerintah Desa Sukamaju" },
      { key: "unit", label: "Unit kerja", hint: "Contoh: Kantor Desa, Bagian Pelayanan" },
      { key: "address", label: "Alamat dan kontak", hint: "Contoh: Jl. Contoh Raya No. 12 · Telp. (021) 5550 0100 · surel@instansi.id" },
    ],
  },
  {
    title: "Identitas SOP",
    fields: [
      { key: "title", label: "Judul SOP", hint: "Contoh: Pelayanan Surat Keterangan Domisili" },
      { key: "number", label: "Nomor SOP", locked: true },
      { key: "version", label: "Versi", locked: true },
      { key: "classification", label: "Klasifikasi dokumen", kind: "select" },
    ],
  },
  {
    title: "Tanggal",
    fields: [
      { key: "createdAt", label: "Tanggal pembuatan", kind: "date" },
      { key: "effectiveAt", label: "Tanggal efektif", kind: "date" },
      { key: "reviewAt", label: "Tanggal tinjau ulang", kind: "date" },
      { key: "revisedAt", label: "Tanggal revisi", kind: "date", locked: true },
    ],
  },
];

const FIELDS = GROUPS.flatMap((g) => g.fields);
const fieldOf = (key: Field["key"]) => FIELDS.find((f) => f.key === key)!;

/** `compact`: susunan padat untuk editor HP (kop bersanding dengan logo, tanggal dua kolom, isian otomatis jadi satu pelat). */
export default function MetaForm({ sop, ownerName, readOnly = false, compact = false }: { sop: Sop; ownerName: string; readOnly?: boolean; compact?: boolean }) {
  const apply = useSopStore((s) => s.apply);
  const fileRef = useRef<HTMLInputElement>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const identityRequired: Exclude<keyof SopMeta, "recordingRecords">[] = ["organization", "unit", "title", "effectiveAt", "reviewAt"];
  const identityComplete = identityRequired.filter((key) => sop.meta[key].trim() !== "").length;
  const updateField = (key: Field["key"], value: string) => {
    apply((current) => {
      const patch: Partial<SopMeta> = { [key]: value };
      if (key === "effectiveAt" && value && !current.meta.reviewAt) {
        const review = new Date(`${value}T00:00:00Z`);
        if (!Number.isNaN(review.getTime())) {
          review.setUTCFullYear(review.getUTCFullYear() + 1);
          patch.reviewAt = review.toISOString().slice(0, 10);
        }
      }
      return updateMeta(current, patch);
    });
  };
  const pickLogo = async (file: File) => {
    const res = await logoFromFile(file);
    if (!res.ok) return setLogoError(res.error);
    setLogoError(null);
    apply((s) => updateMeta(s, { logo: res.dataUrl }));
  };
  const control = (f: Field, label: string = f.label) => (
    <>
      <label className="label" htmlFor={`meta-${f.key}`}>{label}{!f.locked && <ReqMark field={f.key} />}</label>
      {f.kind === "select" ? (
        <select id={`meta-${f.key}`} className="field" value={sop.meta[f.key]} disabled={readOnly} onChange={(e) => updateField(f.key, e.target.value)}>
          <option value="">Belum ditentukan</option>
          {CLASSIFICATIONS.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      ) : (
        <input id={`meta-${f.key}`} className={f.locked ? "field field-locked" : "field"} type={f.kind === "date" ? "date" : "text"} list={f.key === "unit" ? "department-options" : undefined} value={sop.meta[f.key]} placeholder={f.hint} readOnly={f.locked} disabled={readOnly && !f.locked} onChange={(e) => updateField(f.key, e.target.value)} onClick={f.kind === "date" ? openDatePicker : undefined} aria-readonly={f.locked || undefined} />
      )}
      {f.key === "unit" && <datalist id="department-options">{DEPARTMENTS.map((department) => <option key={department.id} value={department.name} />)}</datalist>}
      {f.locked && <small className="mt-1 inline-flex items-center gap-1 text-xs text-muted"><IconLock />Diatur otomatis, tidak bisa diubah</small>}
    </>
  );
  const fileInput = <input ref={fileRef} type="file" accept="image/*" disabled={readOnly} className="hidden" aria-label="Pilih berkas logo" onChange={(e) => { const f = e.target.files?.[0]; if (f) pickLogo(f); e.target.value = ""; }} />;

  if (compact) {
    const heading = "border-b border-ink pb-1 text-base font-semibold";
    return (
      <div className="grid gap-5">
        <header className="grid gap-2">
          <h2 className="text-xl font-semibold">Identitas SOP</h2>
          <div className="flex items-center gap-3">
            <div aria-hidden className="flex flex-1 gap-1">
              {identityRequired.map((key, i) => <span key={key} className={`h-1.5 flex-1 rounded-full ${i < identityComplete ? "bg-ok" : "bg-line"}`} />)}
            </div>
            <p className="text-xs text-muted">{identityComplete} dari {identityRequired.length} wajib terisi</p>
          </div>
        </header>

        {/* pelat dokumen: nilai yang diatur sistem, meniru kotak kanan kop */}
        <dl aria-label="Diatur otomatis, tidak bisa diubah" className="grid grid-cols-[minmax(0,1fr)_auto_auto] divide-x divide-line rounded-lg border border-line-strong bg-head text-sm">
          {(["number", "version", "revisedAt"] as const).map((key) => (
            <div key={key} className="min-w-0 px-2.5 py-1.5">
              <dt className="flex items-center gap-1 text-xs text-muted">{key === "number" && <IconLock />}{key === "number" ? "Nomor" : key === "version" ? "Versi" : "Revisi"}</dt>
              <dd className="break-words font-semibold">{sop.meta[key] || "—"}</dd>
            </div>
          ))}
        </dl>

        <section className="grid gap-3">
          <h3 className={heading}>Kop</h3>
          <div className="grid grid-cols-[84px_minmax(0,1fr)] gap-3">
            <div className="flex flex-col gap-1">
              <button type="button" disabled={readOnly} onClick={() => fileRef.current?.click()} aria-label={sop.meta.logo ? "Ganti logo" : "Pilih logo"} className="flex min-h-[84px] flex-1 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-line-strong bg-surface p-1.5 text-center text-xs text-muted">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {sop.meta.logo ? <img src={sop.meta.logo} alt="" className="max-h-20 max-w-full object-contain" /> : <><span className="text-2xl leading-none text-action" aria-hidden>+</span><span>Logo</span><span>opsional</span></>}
              </button>
              {sop.meta.logo && <button type="button" className="btn btn-quiet min-h-8 text-xs text-danger" disabled={readOnly} aria-label="Hapus logo" onClick={() => apply((s) => updateMeta(s, { logo: "" }))}>Hapus</button>}
              {fileInput}
            </div>
            <div className="grid min-w-0 content-start gap-3">
              <div>{control(fieldOf("organization"), "Nama instansi")}</div>
              <div>{control(fieldOf("unit"))}</div>
            </div>
          </div>
          {logoError && <p role="alert" className="text-xs text-danger">{logoError}</p>}
          <div>{control(fieldOf("address"))}</div>
        </section>

        <section className="grid gap-3">
          <h3 className={heading}>Dokumen</h3>
          <div>{control(fieldOf("title"))}</div>
          <div>{control(fieldOf("classification"), "Klasifikasi")}</div>
        </section>

        <section className="grid gap-3">
          <h3 className={heading}>Tanggal</h3>
          <div className="grid grid-cols-2 items-end gap-3">
            <div className="min-w-0">{control(fieldOf("effectiveAt"), "Berlaku efektif")}</div>
            <div className="min-w-0">{control(fieldOf("reviewAt"), "Tinjau ulang")}</div>
          </div>
          <div>{control(fieldOf("createdAt"))}</div>
        </section>
      </div>
    );
  }
  return (
    <div className="grid gap-6">
      <div className="grid grid-cols-1 gap-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold">Identitas SOP</h2>
          <p className="text-sm text-muted">{readOnly ? "Hanya dapat dibaca." : "Isi identitas dan tanggal dokumen."} · {identityComplete} dari {identityRequired.length} bidang wajib terisi</p>
        </div>
      </header>
      {GROUPS.map((g) => (
        <fieldset key={g.title} className="grid min-w-0 grid-cols-1 gap-4 border-t border-ink pt-3">
          <legend className="-mt-px pr-3 text-xl font-semibold">{g.title}</legend>
          {g.note && <p className="-mt-2 text-xs text-muted">{g.note}</p>}
          {g.title === "Kop" && (
            <div className="flex flex-wrap items-center gap-4 rounded-lg border border-line bg-surface p-3">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded border border-line bg-paper text-xs text-muted">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {sop.meta.logo ? <img src={sop.meta.logo} alt="Logo instansi" className="max-h-full max-w-full object-contain" /> : "Logo"}
              </div>
              <div className="min-w-0 flex-1 basis-56">
                <p className="font-semibold">Logo instansi</p>
                <p className="text-xs text-muted">Opsional. Tampil di kiri kop dokumen. Gambar diperkecil otomatis dan disimpan bersama SOP.</p>
                {logoError && <p role="alert" className="mt-1 text-xs text-danger">{logoError}</p>}
              </div>
              <div className="flex gap-2">
                <button className="btn" disabled={readOnly} onClick={() => fileRef.current?.click()}>{sop.meta.logo ? "Ganti logo" : "Pilih logo"}</button>
                {sop.meta.logo && <button className="btn btn-danger" disabled={readOnly} onClick={() => apply((s) => updateMeta(s, { logo: "" }))}>Hapus logo</button>}
              </div>
              {fileInput}
            </div>
          )}
          <div className="grid gap-4 @min-[520px]:grid-cols-2">
            {g.fields.map((f) => (
              <div key={f.key} className={WIDE_FIELDS.includes(f.key) ? "@min-[520px]:col-span-2" : undefined}>
                {control(f)}
              </div>
            ))}
          </div>
        </fieldset>
      ))}
      </div>
      <aside data-kop className="h-fit rounded-xl border border-line bg-surface p-5 max-lg:hidden xl:hidden">
        <p className="label">Pratinjau kop</p>
        <div className="mt-3 border border-ink text-xs" aria-label="Pratinjau tabel kop dokumen">
          <div className="grid grid-cols-[52px_1fr_104px]">
            <div className="flex items-center justify-center border-r border-line-strong p-2">
              {sop.meta.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={sop.meta.logo} alt="" className="max-h-10 max-w-10 object-contain" />
              ) : (
                <span className="grid h-9 w-9 place-items-center border border-ink text-xs font-bold">SOP</span>
              )}
            </div>
            <div className="min-w-0 border-r border-line-strong p-2">
              <p className="break-words font-bold uppercase leading-4">{sop.meta.organization || "Nama perusahaan/instansi"}</p>
              <p className="mt-0.5 font-semibold">{sop.meta.unit || "Unit kerja/departemen"}</p>
            </div>
            <div className="text-xs">
              <p className="border-b border-line-strong bg-head p-1 text-center font-bold">SOP</p>
              <p className="flex justify-between gap-1 border-b border-line p-1"><span className="text-muted">No.</span><b className="truncate">{sop.meta.number || "–"}</b></p>
              <p className="flex justify-between gap-1 border-b border-line p-1"><span className="text-muted">Revisi</span><b>{sop.meta.version || "00"}</b></p>
              <p className="flex justify-between gap-1 p-1"><span className="text-muted">Hal.</span><b>1 dari …</b></p>
            </div>
          </div>
          <div className="border-t border-ink bg-paper p-2">
            <p className="text-xs font-bold uppercase tracking-widest text-muted">Judul prosedur</p>
            <p className="mt-0.5 text-base font-semibold leading-5">{sop.meta.title || "Judul SOP"}</p>
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-sm">
          <dt className="text-muted">Nomor</dt><dd>{sop.meta.number || "—"}</dd>
          <dt className="text-muted">Versi</dt><dd>{sop.meta.version || "1.0"}</dd>
          <dt className="text-muted">Pemilik</dt><dd>{ownerName || "—"}</dd>
          <dt className="text-muted">Tanggal efektif</dt><dd>{sop.meta.effectiveAt || "—"}</dd>
          <dt className="text-muted">Tinjau ulang</dt><dd>{sop.meta.reviewAt || "—"}</dd>
        </dl>
      </aside>
    </div>
  );
}
