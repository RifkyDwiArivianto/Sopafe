"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { layout } from "@/domain/layout";
import { DOC_STATUS_LABEL, type Sop } from "@/domain/sop";
import { IconFitWidth } from "../editor/icons";
import FlowchartSvg from "./FlowchartSvg";
import { exportFlowchartPng } from "./exportPng";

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
  /* digambar ulang di luar layar: ukuran penuh, tanpa sorotan langkah, tidak bergantung lebar panel */
  const [exporting, setExporting] = useState(false);
  const [failed, setFailed] = useState(false);
  const source = useRef<HTMLDivElement>(null);
  const full = useMemo(() => (exporting ? layout(sop, { laneWidth: 220, tall: true, labelFontSize: 14 }) : null), [sop, exporting]);
  useEffect(() => {
    const svg = source.current?.querySelector("svg");
    if (!exporting || !svg) return;
    const { title, number, version } = sop.meta;
    const subtitle = [number, `v${version || "1.0"}`, DOC_STATUS_LABEL[sop.status]].filter(Boolean).join(" · ");
    const legend = [
      sop.steps.some((s) => s.controlPoint) && "(!) = titik kontrol",
      full?.edges.some((e) => e.back) && "Garis putus-putus = kembali ke langkah sebelumnya",
    ].filter(Boolean).join("     ");
    const name = (title || "SOP").replace(/[^\p{L}\p{N}]+/gu, "-");
    exportFlowchartPng(svg, title || "SOP tanpa judul", subtitle, legend, `flowchart-${name}.png`)
      .catch(() => setFailed(true))
      .finally(() => setExporting(false));
  }, [exporting, full, sop]);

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
          {sop.steps.length > 0 && (
            <button type="button" className="btn text-sm" disabled={exporting} onClick={() => { setFailed(false); setExporting(true); }}>
              Unduh PNG
            </button>
          )}
        </div>
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-muted" aria-label="Arti bentuk simbol">
          <li><span aria-hidden className="mr-1 inline-block h-2.5 w-4 rounded-full bg-ink align-middle" />Mulai/Selesai</li>
          <li><span aria-hidden className="mr-1 inline-block h-2.5 w-4 rounded-[2px] border border-ink bg-white align-middle" />Proses</li>
          <li><span aria-hidden className="mr-1 inline-block h-2.5 w-4 border border-decision bg-decision-soft align-middle" />Keputusan</li>
          <li><span aria-hidden className="mr-1 inline-block h-2.5 w-4 border border-doc bg-doc-soft align-middle" />Dokumen</li>
          {sop.steps.some((s) => s.controlPoint) && <li><span aria-hidden className="mr-1 inline-grid h-3.5 w-3.5 place-items-center rounded-full bg-decision text-[9px] font-bold text-white align-middle">!</span>Titik kontrol</li>}
          {L.edges.some((e) => e.back) && <li><span aria-hidden className="mr-1 inline-block w-4 border-t border-dashed border-ink align-middle" />Kembali ke langkah sebelumnya</li>}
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
      {failed && <p role="alert" className="pt-2 text-sm text-danger">Flowchart gagal diunduh. Coba lagi, atau pakai Cetak / Simpan PDF.</p>}
      {full && (
        <div ref={source} aria-hidden className="no-print pointer-events-none fixed top-0 -left-[10000px]" style={{ width: full.width }}>
          <FlowchartSvg layout={full} steps={sop.steps} mode="text" fontSize={14} rowLines={false} ariaLabel="Salinan untuk unduhan" />
        </div>
      )}
    </section>
  );
}
