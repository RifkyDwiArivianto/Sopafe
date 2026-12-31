"use client";

import { useId, useLayoutEffect, useRef } from "react";
import { isMarked, labelFit, type EdgePath, type Layout, type NodeBox } from "@/domain/layout";
import type { Step } from "@/domain/sop";
import { WORD_OVERFLOW, wrapLines } from "@/domain/text";

interface Props {
  layout: Layout;
  steps: Step[];
  /** "text": teks langkah di dalam simbol + lencana nomor. "number": hanya nomor (untuk dokumen, uraian ada di tabel). "label": kata kunci singkat di dalam simbol. */
  mode: "text" | "number" | "label";
  /** cetak hitam-putih: keputusan dan dokumen berlatar putih, tanpa tanda seru titik kontrol */
  mono?: boolean;
  /** warna garis tabel (header, lajur, baris); bawaan tinta */
  gridColor?: string;
  /** hanya gambar baris [start, end) beserta header (untuk satu halaman cetak) */
  rows?: [number, number];
  /** dengan `rows`: panah yang menyeberang halaman diganti penanda "ke N" / "dari N", bukan garis terpotong */
  connectors?: boolean;
  /** garis kembali yang jauh (beda lajur, berjarak dua baris atau lebih) diganti penanda */
  loopMarkers?: boolean;
  /** judul pita atas header lajur, mis. "Pelaksana" */
  groupLabel?: string;
  rowLines?: boolean;
  /** ukuran huruf teks simbol (default 11; di editor 12) */
  fontSize?: number;
  /** gambar memenuhi lebar wadah (untuk thumbnail), bukan ukuran asli */
  fit?: "meet" | "slice";
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  /** garis bisa dipilih (untuk diatur) */
  onSelectEdge?: (from: string, index: number) => void;
  selectedEdge?: { from: string; index: number } | null;
  ariaLabel: string;
}

const INK = "var(--color-ink)";
const FONT = 11;

function shapeColors(type: Step["type"], mono = false) {
  if (mono && (type === "decision" || type === "document")) return { fill: "#fff", stroke: INK, text: INK };
  switch (type) {
    case "start":
    case "end":
      return { fill: "#e8edf7", stroke: INK, text: INK };
    case "decision":
      return { fill: "var(--color-decision-soft)", stroke: "var(--color-decision)", text: INK };
    case "document":
      return { fill: "var(--color-doc-soft)", stroke: "var(--color-doc)", text: INK };
    default:
      return { fill: "#fff", stroke: INK, text: INK };
  }
}

function Shape({ n, selected, mono }: { n: NodeBox; selected: boolean; mono: boolean }) {
  const c = shapeColors(n.type, mono);
  const isTerminator = n.type === "start" || n.type === "end";
  const common = { fill: c.fill, stroke: selected ? "var(--color-action)" : c.stroke, strokeWidth: selected ? 2.5 : isTerminator ? 1.75 : 1.25 };
  const { x, y, w, h } = n;
  if (n.type === "decision") return <polygon points={`${x + w / 2},${y} ${x + w},${y + h / 2} ${x + w / 2},${y + h} ${x},${y + h / 2}`} {...common} />;
  if (n.type === "document") {
    const d = `M${x},${y} H${x + w} V${y + h - 8} C${x + w * 0.75},${y + h - 16} ${x + w * 0.75},${y + h} ${x + w * 0.5},${y + h - 8} S${x + w * 0.25},${y + h - 16} ${x},${y + h - 8} Z`;
    return <path d={d} {...common} />;
  }
  return <rect x={x} y={y} width={w} height={h} rx={n.type === "process" ? 3 : h / 2} {...common} />;
}

export default function FlowchartSvg({ layout: L, steps, mode, mono = false, gridColor, rows, connectors = false, loopMarkers = false, groupLabel, rowLines, fontSize = FONT, fit, selectedId, onSelect, onSelectEdge, selectedEdge, ariaLabel }: Props) {
  const GRID = gridColor ?? INK;
  const markerId = `arrow-${useId().replace(/:/g, "")}`;
  const svgRef = useRef<SVGSVGElement>(null);
  /* Jaring pengaman: lebar huruf hanya perkiraan dan beda tiap font/mesin cetak. Setelah digambar, baris yang
     ternyata lebih lebar dari bagian dalam simbol dipepatkan (textLength) supaya tidak pernah keluar dari simbol. */
  useLayoutEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const fitAll = () => {
      svg.querySelectorAll<SVGTextElement>("text[data-max]").forEach((t) => {
        t.removeAttribute("textLength");
        t.removeAttribute("lengthAdjust");
        const max = Number(t.dataset.max);
        const w = t.getComputedTextLength();
        if (max > 0 && w > max) {
          t.setAttribute("textLength", String(max));
          t.setAttribute("lengthAdjust", "spacingAndGlyphs");
        }
      });
    };
    fitAll();
    void document.fonts?.ready.then(fitAll);
  });
  const [r0, r1] = rows ?? [0, L.rows.length];
  const bodyTop = L.rows[r0]?.top ?? L.headerHeight;
  const bodyBottom = r1 > r0 ? L.rows[r1 - 1].top + L.rows[r1 - 1].height : bodyTop;
  const height = L.headerHeight + (bodyBottom - bodyTop);
  const shift = bodyTop - L.headerHeight;
  const numbers = new Map(steps.map((s, i) => [s.id, i + 1]));
  const byId = new Map(steps.map((s) => [s.id, s]));
  const band = groupLabel ? L.headerHeight / 2 : 0;
  /* Panah yang tujuannya di halaman lain: garisnya terpotong di tepi halaman tanpa kepala panah;
     kepala panah hanya muncul di halaman tempat tujuan berada. */
  const endVisible = (y: number) => y >= bodyTop - 0.5 && y <= bodyBottom + 0.5;
  const inRange = (n: NodeBox) => n.row >= r0 && n.row < r1;
  const onPage = (id: string) => inRange(L.nodes[id]);
  const long = (e: EdgePath) => isMarked(L, e, loopMarkers);
  const crossing = L.edges.filter((e) => long(e) || (connectors && onPage(e.from) !== onPage(e.to)));
  const drawn = L.edges.filter((e) => !long(e) && (!connectors || (onPage(e.from) && onPage(e.to))));
  /* penanda masuk digabung per tujuan: "dari 6, 7" */
  const incoming = new Map<string, number[]>();
  for (const e of crossing) if (onPage(e.to)) incoming.set(e.to, [...(incoming.get(e.to) ?? []), numbers.get(e.from)!]);
  const pill = (cx: number, cy: number, text: string) => {
    const w = text.length * 4.6 + 8;
    return (
      <>
        <rect x={cx - w / 2} y={cy - 6.5} width={w} height={13} rx={6.5} fill="#fff" stroke={INK} strokeWidth={1} />
        <text x={cx} y={cy + 3} textAnchor="middle" fontSize={9} fontWeight={600} fill={INK}>{text}</text>
      </>
    );
  };
  const isSelected = (e: EdgePath) => selectedEdge?.from === e.from && selectedEdge.index === e.index;
  const pick = (e: EdgePath) => {
    if (!onSelectEdge) return {};
    const open = () => onSelectEdge(e.from, e.index);
    return {
      role: "button",
      tabIndex: 0,
      "aria-label": `Garis ${e.label ? `${e.label}: ` : ""}${numbers.get(e.from)} ke ${numbers.get(e.to)}`,
      "aria-pressed": isSelected(e),
      className: "fc-line",
      style: { cursor: "pointer" },
      onClick: open,
      onKeyDown: (ev: React.KeyboardEvent) => (ev.key === "Enter" || ev.key === " ") && (ev.preventDefault(), open()),
    };
  };
  const pathOf = (e: EdgePath) => e.points.map((p, k) => `${k ? "L" : "M"}${p.x},${p.y}`).join(" ");
  const charW = (5.9 * fontSize) / FONT;
  const lineH = (13 * fontSize) / FONT;

  return (
    <svg ref={svgRef} role={onSelect ? "group" : "img"} aria-label={ariaLabel} {...(fit ? { preserveAspectRatio: fit === "slice" ? "xMidYMin slice" : "xMidYMin meet" } : { width: L.width, height })} viewBox={`0 0 ${L.width} ${height}`} style={{ display: "block", maxWidth: fit ? "100%" : "none", fontFamily: "inherit" }}>
      <defs>
        <marker id={markerId} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto">
          <path d="M0,0 L10,5 L0,10 z" fill={INK} />
        </marker>
        <clipPath id={`${markerId}-clip`}>
          <rect x={0} y={L.headerHeight} width={L.width} height={bodyBottom - bodyTop} />
        </clipPath>
      </defs>

      {/* header lajur */}
      <rect x={0} y={0} width={L.width} height={L.headerHeight} fill="var(--color-head)" />
      {groupLabel && (
        <>
          <text x={L.width / 2} y={band / 2 + 4} textAnchor="middle" fontSize={FONT} fontWeight={600} fill={INK}>
            {groupLabel}
          </text>
          <line x1={0} x2={L.width} y1={band} y2={band} stroke={GRID} />
        </>
      )}
      {L.lanes.map((lane) => {
        /* dokumen cetak: nama lajur boleh dua baris, agar jabatan panjang terbaca utuh */
        const wrap = mono;
        const max = wrap ? Math.max(6, Math.floor(lane.w / 5.3)) : Math.max(4, Math.floor(lane.w / 6.4));
        const parts = wrap ? wrapLines(lane.name, max, 2) : [lane.name.length > max ? `${lane.name.slice(0, max - 1)}…` : lane.name];
        const name = parts.join(" ");
        const hs = wrap ? 10 : FONT;
        return (
          <g key={lane.id}>
            <text textAnchor="middle" fontSize={hs} fontWeight={600} fill={INK}>
              {(parts.length ? parts : ["(tanpa nama)"]).map((ln, i, all) => (
                <tspan key={i} x={lane.x + lane.w / 2} y={band + (L.headerHeight - band) / 2 + 4 - ((all.length - 1) * (hs + 1)) / 2 + i * (hs + 1)}>{ln}</tspan>
              ))}
              <title>{lane.name || name}</title>
            </text>
            {lane.x > 0 && <line x1={lane.x} x2={lane.x} y1={band} y2={height} stroke={rowLines ? GRID : "var(--color-line-strong)"} />}
          </g>
        );
      })}
      <line x1={0} x2={L.width} y1={L.headerHeight} y2={L.headerHeight} stroke={GRID} />
      {rowLines && <line x1={L.width - 0.5} x2={L.width - 0.5} y1={0} y2={height} stroke={GRID} />}

      <g clipPath={`url(#${markerId}-clip)`}>
        <g transform={`translate(0, ${-shift})`}>
          {rowLines &&
            L.rows.slice(r0, r1).map((r, i) => <line key={i} x1={0} x2={L.width} y1={r.top + r.height} y2={r.top + r.height} stroke={GRID} />)}

          {drawn.map((e, i) => (
            <g key={`${e.from}-${e.to}-${i}`} {...pick(e)}>
              {isSelected(e) && <path d={pathOf(e)} fill="none" stroke="var(--color-action)" strokeOpacity={0.35} strokeWidth={7} strokeLinejoin="round" />}
              {onSelectEdge && <path d={pathOf(e)} fill="none" stroke="transparent" strokeWidth={22} pointerEvents="stroke" />}
              <path d={pathOf(e)} fill="none" stroke={INK} strokeWidth={1.25} strokeDasharray={e.back ? "4 3" : undefined} markerEnd={endVisible(e.points[e.points.length - 1].y) ? `url(#${markerId})` : undefined} />
              {e.label && e.labelAt && (
                <text x={e.labelAt.x} y={e.labelAt.y} textAnchor="middle" fontSize={Math.max(FONT, fontSize)} fill={INK} stroke="#fff" strokeWidth={3.5} paintOrder="stroke" fontWeight={600}>
                  {e.label}
                </text>
              )}
            </g>
          ))}

          {crossing.filter((e) => onPage(e.from)).map((e) => {
            const [p0, p1] = e.points;
            const side = Math.sign(p1.x - p0.x);
            const text = `ke ${numbers.get(e.to)}`;
            const half = (text.length * 4.6 + 8) / 2;
            const end = side ? { x: p0.x + side * 10, y: p0.y } : { x: p0.x, y: p0.y + 4 };
            /* di lajur paling tepi penanda samping bisa keluar gambar: turunkan sedikit dan geser ke dalam */
            const rawX = end.x + side * half;
            const px = Math.min(L.width - half - 1, Math.max(half + 1, rawX));
            const py = !side ? end.y + 6.5 : px === rawX ? end.y : end.y + 13;
            return (
              <g key={`out-${e.from}-${e.index}`} {...pick(e)}>
                <path d={`M${p0.x},${p0.y} L${end.x},${end.y}`} stroke={INK} strokeWidth={1.25} />
                {isSelected(e) && <rect x={px - half - 3} y={py - 9.5} width={half * 2 + 6} height={19} rx={9.5} fill="var(--color-action)" fillOpacity={0.35} />}
                {onSelectEdge && <rect x={px - 22} y={py - 14} width={44} height={28} fill="transparent" />}
                {pill(px, py, text)}
                {e.label && e.labelAt && (
                  // cabang bawah: label diletakkan di samping penanda, bukan menimpanya
                  <text x={side ? e.labelAt.x : p0.x + half + 4} y={side ? e.labelAt.y : p0.y + 14} textAnchor={side ? "middle" : "start"} fontSize={Math.max(FONT, fontSize)} fill={INK} stroke="#fff" strokeWidth={3.5} paintOrder="stroke" fontWeight={600}>{e.label}</text>
                )}
              </g>
            );
          })}
          {[...incoming].map(([id, from]) => {
            const n = L.nodes[id];
            const text = `dari ${[...from].sort((a, b) => a - b).join(", ")}`;
            const half = (text.length * 4.6 + 8) / 2;
            if (!rows) {
              // di editor jarak antarbaris longgar tetapi sisi lajur sempit: penanda di atas kanan simbol
              const diamond = n.type === "decision";
              const x = diamond ? n.x + n.w * 0.75 : n.x + n.w - half - 4;
              const y = diamond ? n.y + n.h * 0.25 : n.y;
              return (
                <g key={`in-${id}`}>
                  <path d={`M${x},${n.y - 14} V${y}`} stroke={INK} strokeWidth={1.25} markerEnd={`url(#${markerId})`} />
                  {pill(x, n.y - 19, text)}
                </g>
              );
            }
            const dir = n.lane === 0 ? 1 : -1; // lajur paling kiri: penanda di kanan agar tidak keluar tabel
            /* belah ketupat: masuk ke puncaknya, karena sisi kiri-kanan dipakai cabang "Ya/Tidak" */
            const decision = n.type === "decision";
            const edge = decision ? n.x + n.w / 2 : dir > 0 ? n.x + n.w : n.x;
            const reach = decision ? n.w / 2 : 16;
            const y = decision ? n.y : n.y + n.h / 2;
            return (
              <g key={`in-${id}`}>
                <path d={`M${edge + dir * reach},${y} L${edge},${y}`} stroke={INK} strokeWidth={1.25} markerEnd={`url(#${markerId})`} />
                {pill(edge + dir * (reach + half), y, text)}
              </g>
            );
          })}

          {Object.values(L.nodes)
            .filter(inRange)
            .map((n) => {
              const s = byId.get(n.id)!;
              const num = numbers.get(n.id)!;
              const c = shapeColors(n.type, mono);
              const selected = selectedId === n.id;
              const inner = n.type === "decision" ? n.w * 0.56 : n.w - 14;
              /* mode label (dokumen cetak): tinggi simbol sudah disesuaikan layout, jadi teks tidak dipotong */
              const fit = mode !== "number" ? labelFit(n.type, s.label?.trim() || s.text, n.w, fontSize) : null;
              const nodeFont = fit?.fontSize ?? fontSize;
              const maxW = n.type === "decision" ? n.w * 0.6 : n.w - 10;
              /* simbol dokumen: gelombang di bawah memakan ~8px, teks digeser ke atas */
              const textDy = n.type === "document" ? -4 : 0;
              const nodeLineH = fit?.lineH ?? lineH;
              const lines =
                mode === "number"
                  ? []
                  : fit
                    ? fit.lines
                    : wrapLines((s.label?.trim() || s.text), Math.max(4, Math.floor(inner / charW)), Math.max(1, Math.floor((n.h - 8) / lineH)), WORD_OVERFLOW);
              const y0 = n.y + n.h / 2 - ((lines.length - 1) * nodeLineH) / 2 + 4 + textDy;
              /* lencana: di sudut kiri atas bentuk. Pada belah ketupat, sudut kotak pembatas kosong, jadi lencana dipindah ke sisi miringnya. */
              const bx = n.type === "decision" ? n.x + 12 : n.x + 2;
              const by = n.type === "decision" ? n.y + 12 : n.y + 2;
              const interactive = !!onSelect;
              return (
                <g
                  key={n.id}
                  role={interactive ? "button" : undefined}
                  tabIndex={interactive ? 0 : undefined}
                  aria-label={interactive ? `Langkah ${num}: ${s.text || "tanpa uraian"}` : undefined}
                  style={interactive ? { cursor: "pointer" } : undefined}
                  onClick={interactive ? () => onSelect(n.id) : undefined}
                  onKeyDown={interactive ? (ev) => (ev.key === "Enter" || ev.key === " ") && (ev.preventDefault(), onSelect(n.id)) : undefined}
                >
                  <title>{`${num}. ${s.text}`}</title>
                  <Shape n={n} selected={selected} mono={mono} />
                  {s.controlPoint && !mono && (
                    <>
                      <circle cx={n.x + n.w - 3} cy={n.y + 3} r={7} fill="var(--color-decision)" stroke="#fff" strokeWidth={1} />
                      <text x={n.x + n.w - 3} y={n.y + 6} textAnchor="middle" fontSize={9} fontWeight={700} fill="#fff">!</text>
                    </>
                  )}
                  {mode === "number" ? (
                    <text x={n.x + n.w / 2} y={n.y + n.h / 2 + 4} textAnchor="middle" fontSize={FONT} fontWeight={600} fill={c.text}>
                      {num}
                    </text>
                  ) : (
                    <>
                      {lines.map((ln, i) => (
                        <text key={i} x={n.x + n.w / 2} y={y0 + i * nodeLineH} textAnchor="middle" fontSize={nodeFont} fill={c.text} data-max={maxW}>
                          {ln}
                        </text>
                      ))}
                      {mode === "text" && (
                        <>
                          <circle cx={bx} cy={by} r={10} fill="var(--color-action)" stroke="#fff" strokeWidth={1.5} />
                          <text x={bx} y={by + 4} textAnchor="middle" fontSize={FONT} fontWeight={600} fill="#fff">
                            {num}
                          </text>
                        </>
                      )}
                    </>
                  )}
                </g>
              );
            })}
        </g>
      </g>
    </svg>
  );
}
