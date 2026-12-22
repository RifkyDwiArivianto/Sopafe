"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { layout } from "@/domain/layout";
import type { Sop } from "@/domain/sop";
import { IconFitWidth } from "../editor/icons";
import FlowchartSvg from "./FlowchartSvg";

/** `embedded`: dipasang di panel samping yang sudah punya gulir sendiri, jadi kanvas tidak membatasi tingginya lagi. */
export default function FlowchartPanel({ sop, selectedId, onSelect, embedded = false }: { sop: Sop; selectedId: string | null; onSelect: (id: string) => void; embedded?: boolean }) {
  /* Lebar lajur mengikuti lebar panel (antara 150 dan 220 px) supaya semua pelaksana terlihat tanpa geser ke samping bila memungkinkan. */
  const canvasRef = useRef<HTMLDivElement>(null);
  const [avail, setAvail] = useState(0);
  useLayoutEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const read = () => setAvail(el.clientWidth);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const lanes = Math.max(1, sop.actors.length);
  const laneWidth = avail > 0 ? Math.max(150, Math.min(220, Math.floor((avail - 2) / lanes))) : 220;
  /* Muat ke lebar panel: gambar diperkecil secara proporsional (tidak pernah diperbesar). Bawaan: aktif untuk 4 lajur ke bawah. */
  const [fitChoice, setFitChoice] = useState<boolean | null>(null);
  const fit = fitChoice ?? lanes <= 4;
  const L = useMemo(() => layout(sop, { laneWidth, tall: true }), [sop, laneWidth]);
  return (
    <section aria-label="Flowchart" className="min-w-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 pb-2">
        <div className="flex items-center gap-2">
          <h2 className="serif text-xl font-semibold">Flowchart</h2>
          <button
            type="button"
            className="btn btn-icon"
            style={{ minHeight: 0, width: 28, height: 28, padding: 0, background: fit ? "var(--color-action-soft)" : undefined }}
            aria-pressed={fit}
            aria-label="Muat flowchart ke lebar panel"
            title={fit ? "Tampilkan ukuran asli" : "Muat ke lebar panel"}
            onClick={() => setFitChoice(!fit)}
          >
            <IconFitWidth />
          </button>
        </div>
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-muted" aria-label="Arti bentuk simbol">
          <li><span aria-hidden className="mr-1 inline-block h-2.5 w-4 rounded-full bg-ink align-middle" />Mulai/Selesai</li>
          <li><span aria-hidden className="mr-1 inline-block h-2.5 w-4 rounded-[2px] border border-ink bg-white align-middle" />Proses</li>
          <li><span aria-hidden className="mr-1 inline-block h-2.5 w-4 border border-decision bg-decision-soft align-middle" />Keputusan</li>
          <li><span aria-hidden className="mr-1 inline-block h-2.5 w-4 border border-doc bg-doc-soft align-middle" />Dokumen</li>
        </ul>
      </div>
      <div ref={canvasRef} className={`${embedded ? "" : "max-h-[calc(100vh-11rem)] "}overflow-auto border border-line-strong bg-surface`} tabIndex={0} role="region" aria-label="Kanvas flowchart, dapat digulir">
        {sop.steps.length === 0 ? (
          <p className="p-6 text-muted">Belum ada langkah. Tambahkan langkah di tabel; flowchart tersusun otomatis.</p>
        ) : (
          <div style={fit ? { maxWidth: L.width } : undefined}>
            <FlowchartSvg layout={L} steps={sop.steps} mode="text" fontSize={12} rowLines={false} fit={fit ? "meet" : undefined} selectedId={selectedId} onSelect={onSelect} ariaLabel={`Flowchart ${sop.meta.title || "SOP"} dengan ${sop.steps.length} langkah dan ${sop.actors.length} pelaksana`} />
          </div>
        )}
      </div>
    </section>
  );
}
