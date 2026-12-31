"use client";

import { useEffect } from "react";
import { isMarked, type EdgePath, type Layout } from "@/domain/layout";
import type { ExitSide, Step } from "@/domain/sop";

const SIDES: { value: ExitSide; name: string }[] = [
  { value: "left", name: "Kiri" },
  { value: "bottom", name: "Bawah" },
  { value: "right", name: "Kanan" },
];

interface Props {
  layout: Layout;
  edge: EdgePath;
  steps: Step[];
  loopMarkers: boolean;
  /** layar lebar: jarak dari kanan agar panel berada di samping flowchart, bukan menutupinya */
  right?: number;
  onChange: (patch: { side?: ExitSide; marker?: boolean } | null) => void;
  onClose: () => void;
}

/** Pengaturan satu garis flowchart: lembar bawah di HP, panel melayang di layar lebar. */
export default function EdgeSheet({ layout, edge, steps, loopMarkers, right, onChange, onClose }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const number = (id: string) => steps.findIndex((s) => s.id === id) + 1;
  const name = `Garis ${edge.label ? `"${edge.label}": ` : ""}${number(edge.from)} → ${number(edge.to)}`;
  const marked = isMarked(layout, edge, loopMarkers);
  /* sisi yang sedang dipakai cabang lain dari langkah yang sama */
  const others = layout.edges.filter((e) => e.from === edge.from && e.index !== edge.index);
  const busy = SIDES.flatMap((s) => {
    const by = others.find((e) => e.side === s.value);
    return by && s.value !== edge.side ? [{ ...s, by }] : [];
  });
  return (
    <div role="group" aria-label={name} style={right === undefined ? undefined : { right }} className="no-print fixed z-30 space-y-3 border border-line-strong bg-surface p-4 shadow-lg max-lg:inset-x-0 max-lg:bottom-[calc(3.5rem+env(safe-area-inset-bottom))] max-lg:rounded-t-xl lg:right-4 lg:bottom-4 lg:w-[340px] lg:rounded-xl">
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 font-semibold">{name}</p>
        <button type="button" className="btn btn-icon min-h-11 min-w-11" aria-label="Tutup pengaturan garis" onClick={onClose}>✕</button>
      </div>
      <fieldset>
        <legend className="pb-1 text-sm text-muted">Keluar dari sisi</legend>
        <div className="flex gap-1">
          {SIDES.map((s) => (
            <button key={s.value} type="button" className={`btn min-h-11 flex-1 ${edge.side === s.value ? "btn-primary" : ""}`} aria-pressed={edge.side === s.value} disabled={busy.some((b) => b.value === s.value)} onClick={() => onChange({ side: s.value })}>
              {s.name}
            </button>
          ))}
        </div>
        {busy.map((b) => (
          <p key={b.value} className="pt-1 text-[13px] text-muted">Sisi {b.name.toLowerCase()} sudah dipakai garis {b.by.label ? `"${b.by.label}"` : `ke ${number(b.by.to)}`}.</p>
        ))}
      </fieldset>
      <fieldset>
        <legend className="pb-1 text-sm text-muted">Cara digambar</legend>
        <div className="flex gap-1">
          <button type="button" className={`btn min-h-11 flex-1 ${marked ? "" : "btn-primary"}`} aria-pressed={!marked} onClick={() => onChange({ marker: false })}>Garis penuh</button>
          <button type="button" className={`btn min-h-11 flex-1 ${marked ? "btn-primary" : ""}`} aria-pressed={marked} onClick={() => onChange({ marker: true })}>Penanda &quot;ke {number(edge.to)}&quot;</button>
        </div>
      </fieldset>
      <button type="button" className="btn min-h-11 w-full" disabled={!edge.custom} onClick={() => onChange(null)}>Kembalikan ke otomatis</button>
    </div>
  );
}
