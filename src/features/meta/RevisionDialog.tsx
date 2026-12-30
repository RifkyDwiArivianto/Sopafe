"use client";

import { useState } from "react";
import { bumpVersion } from "@/domain/version";

/** Dialog "Mulai revisi" untuk SOP yang sudah berlaku. */
export default function RevisionDialog({ version, onClose, onCreate }: { version: string; onClose: () => void; onCreate: (version: string, description: string, sections?: string) => void }) {
  const [kind, setKind] = useState<"minor" | "major">("minor");
  const [description, setDescription] = useState("");
  const [sections, setSections] = useState("");
  const current = version || "1.0";
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="revision-modal-title"
      className="no-print fixed inset-0 z-50 grid place-items-center bg-black/40 p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}
    >
      <div className="grid w-full max-w-md gap-4 rounded-xl border border-line bg-surface p-5 shadow-lg">
        <div>
          <h3 id="revision-modal-title" className="text-lg font-semibold">Mulai Revisi SOP</h3>
          <p className="mt-1 text-sm text-muted">
            Membuat draf revisi baru tanpa mengubah dokumen v{current} yang sedang berlaku. Perubahan tercatat otomatis di Riwayat Revisi setelah terbit.
          </p>
        </div>
        <div className="grid gap-1.5">
          <label className="label" htmlFor="rev-kind">Jenis revisi</label>
          <select id="rev-kind" className="field" autoFocus value={kind} onChange={(e) => setKind(e.target.value as "minor" | "major")}>
            <option value="minor">Revisi Minor (v{current} → v{bumpVersion(current, "minor")})</option>
            <option value="major">Revisi Major (v{current} → v{bumpVersion(current, "major")})</option>
          </select>
        </div>
        <div className="grid gap-1.5">
          <label className="label" htmlFor="rev-desc">Uraian perubahan (wajib)</label>
          <textarea id="rev-desc" className="field" rows={2} placeholder="Ringkasan perubahan yang akan dilakukan" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="grid gap-1.5">
          <label className="label" htmlFor="rev-sections">Bagian yang diubah (opsional)</label>
          <input id="rev-sections" className="field" placeholder="Contoh: Bagian 6.1 dan 7" value={sections} onChange={(e) => setSections(e.target.value)} />
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn" onClick={onClose}>Batal</button>
          <button type="button" className="btn btn-primary" disabled={!description.trim()} onClick={() => { onCreate(bumpVersion(current, kind), description.trim(), sections.trim()); onClose(); }}>Buat draf revisi</button>
        </div>
      </div>
    </div>
  );
}
