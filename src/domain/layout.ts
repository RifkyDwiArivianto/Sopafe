import type { ExitSide, Sop, StepType } from "./sop";
import { WORD_OVERFLOW, wrapLines } from "./text";

export interface Point {
  x: number;
  y: number;
}

export interface LayoutOptions {
  laneWidth?: number;
  headerHeight?: number;
  minRowHeight?: number;
  /** tinggi baris minimum per baris (mis. hasil pengukuran teks tabel dokumen) */
  rowHeights?: number[];
  /** batas lebar simbol */
  nodeWidth?: number;
  /** simbol lebih kecil, dipakai di dokumen cetak */
  compact?: boolean;
  /** simbol dokumen cetak yang memuat teks singkat di dalamnya */
  labeled?: boolean;
  /** simbol lebih tinggi agar uraian panjang muat (tampilan di editor) */
  tall?: boolean;
  /** satu langkah per baris, berurutan ke bawah: dipakai dokumen cetak agar tiap langkah punya baris tabel sendiri */
  onePerRow?: boolean;
  /** ukuran huruf teks simbol pada mode labeled (harus sama dengan fontSize FlowchartSvg); bawaan 9 */
  labelFontSize?: number;
}

export interface NodeBox {
  id: string;
  type: StepType;
  lane: number;
  row: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface EdgePath {
  from: string;
  to: string;
  label?: string;
  points: Point[];
  /** sisi mundur (loop) */
  back: boolean;
  labelAt?: Point;
  /** urutan cabang pada langkah asal */
  index: number;
  /** sisi simbol asal tempat garis keluar */
  side: ExitSide;
  /** pilihan pengguna: penanda (true) atau garis penuh (false) */
  marker?: boolean;
  /** true bila sisi atau cara gambarnya dipilih pengguna */
  custom: boolean;
}

export interface Layout {
  width: number;
  height: number;
  headerHeight: number;
  laneWidth: number;
  lanes: { id: string; name: string; x: number; w: number }[];
  rows: { top: number; height: number }[];
  nodes: Record<string, NodeBox>;
  edges: EdgePath[];
}

const SIZE: Record<"normal" | "compact" | "doc" | "tall", Record<StepType, number>> = {
  normal: { start: 36, end: 36, process: 52, document: 56, decision: 68 },
  compact: { start: 24, end: 24, process: 34, document: 38, decision: 46 },
  doc: { start: 24, end: 24, process: 34, document: 38, decision: 48 },
  tall: { start: 40, end: 40, process: 72, document: 76, decision: 92 },
};

/** Metrik teks di dalam simbol; dipakai bersama oleh layout (menghitung tinggi) dan FlowchartSvg (menggambar). */
export function labelMetrics(type: StepType, nodeW: number, fontSize: number) {
  const inner = type === "decision" ? nodeW * 0.56 : nodeW - 14;
  return { maxChars: Math.max(4, Math.floor(inner / ((5.9 * fontSize) / 11))), lineH: (13 * fontSize) / 11 };
}

/** Perkiraan lebar rata-rata satu karakter teks simbol, dalam em; dipakai memeriksa kata terpanjang. */
const LABEL_CHAR_EM = 0.58;
/** Huruf teks simbol dokumen tidak dikecilkan di bawah ini (px; sekitar 6,75 pt saat dicetak). */
export const MIN_LABEL_FONT = 9;

/**
 * Teks di dalam simbol dokumen cetak. Bila kata terpanjang tidak muat di lebar dalam simbol, huruf
 * dikecilkan secukupnya (tidak di bawah MIN_LABEL_FONT, dan tidak pernah di bawah ukuran dasar yang
 * sudah lebih kecil) agar kata tidak meluap keluar simbol. Dipakai bersama oleh layout (menghitung
 * tinggi) dan FlowchartSvg (menggambar), jadi keduanya selalu sepakat.
 */
export function labelFit(type: StepType, text: string, nodeW: number, fontSize: number) {
  const inner = type === "decision" ? nodeW * 0.56 : nodeW - 14;
  const longest = text.trim().split(/\s+/).reduce((max, word) => Math.max(max, word.length), 0);
  let fs = fontSize;
  if (longest > 0) {
    const fits = Math.floor((inner / (longest * LABEL_CHAR_EM)) * 2) / 2; // kelipatan 0,5 px
    if (fits < fs) fs = Math.max(Math.min(fontSize, MIN_LABEL_FONT), fits);
  }
  const { maxChars, lineH } = labelMetrics(type, nodeW, fs);
  return { fontSize: fs, lineH, lines: wrapLines(text, maxChars, 99, WORD_OVERFLOW) };
}

/** Tinggi simbol agar seluruh teks muat tanpa dipotong; tidak pernah lebih kecil dari tinggi dasar. */
function fitHeight(type: StepType, base: number, lines: number, lineH: number) {
  const text = lines * lineH;
  switch (type) {
    case "decision":
      return Math.max(base, Math.ceil(text * 2.1) + 4);
    case "document":
      return Math.max(base, Math.ceil(text) + 20);
    case "process":
      return Math.max(base, Math.ceil(text) + 12);
    default:
      return Math.max(base, Math.ceil(text) + 8);
  }
}

interface RawEdge {
  from: string;
  to: string;
  label?: string;
  key: string;
  index: number;
  side?: ExitSide;
  marker?: boolean;
}

/**
 * Fungsi murni SOP -> posisi simbol dan jalur panah.
 * 1. DFS mendeteksi sisi mundur (loop); sisi itu tidak ikut menghitung baris.
 * 2. Baris = longest-path layering; kolom = indeks pelaksana.
 * 3. Dua simbol di lajur dan baris yang sama: yang kedua turun satu baris.
 * 4. Panah memakai siku ortogonal; sisi mundur lewat koridor di tepi lajur tujuan dan masuk dari samping
 *    simbol tujuan dengan kepala panahnya sendiri, supaya tidak menyatu dengan panah maju yang masuk dari atas.
 */
export function layout(sop: Sop, opts: LayoutOptions = {}): Layout {
  const laneW = opts.laneWidth ?? 180;
  const headerH = opts.headerHeight ?? 32;
  const minRow = opts.minRowHeight ?? (opts.compact ? 60 : opts.tall ? 116 : 92);
  const heights = opts.labeled ? SIZE.doc : opts.compact ? SIZE.compact : opts.tall ? SIZE.tall : SIZE.normal;
  const margin = Math.min(22, Math.round(laneW * 0.1));
  const nodeW = Math.max(36, Math.min(laneW - margin * 2, opts.nodeWidth ?? Infinity));

  const laneOf = new Map(sop.actors.map((a, i) => [a.id, i]));
  const byId = new Map(sop.steps.map((s) => [s.id, s]));
  const order = new Map(sop.steps.map((s, i) => [s.id, i]));

  const edges: RawEdge[] = [];
  for (const s of sop.steps) {
    s.next.forEach((n, i) => {
      if (n.to && n.to !== s.id && byId.has(n.to)) edges.push({ from: s.id, to: n.to, label: n.label, key: `${s.id}:${i}`, index: i, side: n.side, marker: n.marker });
    });
  }
  const outOf = new Map<string, RawEdge[]>();
  for (const e of edges) outOf.set(e.from, [...(outOf.get(e.from) ?? []), e]);

  // 1. sisi mundur
  const state = new Map<string, 1 | 2>();
  const back = new Set<string>();
  const visit = (id: string) => {
    state.set(id, 1);
    for (const e of outOf.get(id) ?? []) {
      const st = state.get(e.to);
      if (st === 1) back.add(e.key);
      else if (!st) visit(e.to);
    }
    state.set(id, 2);
  };
  for (const s of [...sop.steps.filter((s) => s.type === "start"), ...sop.steps]) {
    if (!state.has(s.id)) visit(s.id);
  }

  // 2 + 3. baris
  const forward = edges.filter((e) => !back.has(e.key));
  const preds = new Map<string, string[]>();
  const succs = new Map<string, string[]>();
  for (const e of forward) {
    preds.set(e.to, [...(preds.get(e.to) ?? []), e.from]);
    succs.set(e.from, [...(succs.get(e.from) ?? []), e.to]);
  }
  const indeg = new Map(sop.steps.map((s) => [s.id, (preds.get(s.id) ?? []).length]));
  const rowOf = new Map<string, number>();
  const taken = new Set<string>();
  let lastRow = -1;
  const ready = sop.steps.filter((s) => indeg.get(s.id) === 0).map((s) => s.id);
  while (ready.length) {
    ready.sort((a, b) => order.get(a)! - order.get(b)!);
    const id = ready.shift()!;
    const lane = laneOf.get(byId.get(id)!.actorId) ?? 0;
    let r = 0;
    for (const p of preds.get(id) ?? []) r = Math.max(r, (rowOf.get(p) ?? 0) + 1);
    if (opts.onePerRow) r = Math.max(r, lastRow + 1);
    while (taken.has(`${r}:${lane}`)) r++;
    lastRow = r;
    rowOf.set(id, r);
    taken.add(`${r}:${lane}`);
    for (const t of succs.get(id) ?? []) {
      const d = indeg.get(t)! - 1;
      indeg.set(t, d);
      if (d === 0) ready.push(t);
    }
  }

  /* tinggi tiap simbol; di dokumen cetak mengikuti jumlah baris teks supaya tidak ada yang terpotong */
  const heightOf = new Map<string, number>();
  for (const s of sop.steps) {
    let h = heights[s.type];
    if (opts.labeled || opts.tall) {
      const fs = opts.labelFontSize ?? (opts.tall ? 12 : 9);
      const fit = labelFit(s.type, s.label?.trim() || s.text, nodeW, fs);
      h = fitHeight(s.type, h, fit.lines.length, fit.lineH);
    }
    heightOf.set(s.id, h);
  }

  const rowCount = sop.steps.length ? Math.max(...rowOf.values()) + 1 : 0;
  const rows: Layout["rows"] = [];
  let top = headerH;
  /* simbol berteks di dokumen cetak: baris minimal setinggi simbol tertinggi di baris itu ditambah ruang napas; ruang itu harus cukup untuk saluran panah (6px dari garis baris) ditambah batang dan kepala panah (~10px) */
  const needed: number[] = Array(rowCount).fill(0);
  if (opts.labeled || opts.tall) for (const s of sop.steps) needed[rowOf.get(s.id) ?? 0] = Math.max(needed[rowOf.get(s.id) ?? 0], heightOf.get(s.id)! + (opts.tall ? 56 : 34));
  for (let r = 0; r < rowCount; r++) {
    const height = Math.max(minRow, opts.rowHeights?.[r] ?? 0, needed[r]);
    rows.push({ top, height });
    top += height;
  }

  const nodes: Record<string, NodeBox> = {};
  for (const s of sop.steps) {
    const lane = laneOf.get(s.actorId) ?? 0;
    const row = rowOf.get(s.id) ?? 0;
    const h = heightOf.get(s.id)!;
    nodes[s.id] = {
      id: s.id,
      type: s.type,
      lane,
      row,
      x: lane * laneW + (laneW - nodeW) / 2,
      y: rows[row].top + (rows[row].height - h) / 2,
      w: nodeW,
      h,
    };
  }

  // 4. jalur panah
  const cx = (n: NodeBox) => n.x + n.w / 2;
  const cy = (n: NodeBox) => n.y + n.h / 2;
  const chan = (r: number) => rows[r].top + 6; // saluran masuk: tepat di atas baris r
  const chanOut = (r: number) => rows[r].top + rows[r].height - 6; // saluran keluar: tepat di bawah baris r (terpisah dari saluran masuk baris berikutnya)
  /* celah antara tepi lajur dan simbol; koridor maju di tengahnya, koridor kembali lebih ke luar */
  const gap = (laneW - nodeW) / 2;
  const fwdX = (lane: number) => (lane + 1) * laneW - gap * 0.5;
  const backInset = Math.max(3, gap - 14); // menyisakan ruang untuk kepala panah yang masuk dari samping
  /* sisi simbol yang sudah dipakai panah maju atau label cabang */
  const leftUsed = new Set<string>();

  const sideClear = (a: NodeBox, b: NodeBox) => {
    if (a.type !== "decision" || a.lane === b.lane) return false;
    const [lo, hi] = a.lane < b.lane ? [a.lane + 1, b.lane] : [b.lane, a.lane - 1];
    for (let c = lo; c <= hi; c++) if (taken.has(`${a.row}:${c}`)) return false;
    for (let r = a.row + 1; r < b.row; r++) if (taken.has(`${r}:${b.lane}`)) return false;
    return true;
  };

  const labelsOf = new Map<string, Point[]>();
  const out: EdgePath[] = [];
  /* keputusan yang sisi kanannya sudah dipakai satu cabang: cabang berikutnya keluar dari bawah, supaya garisnya tidak berimpit */
  const rightUsed = new Set<string>();
  /* sisi keluar yang dipilih pengguna dipesan dulu, supaya garis otomatis tidak menumpanginya */
  const chosen = new Map<string, Set<ExitSide>>();
  for (const e of edges) {
    if (!e.side) continue;
    chosen.set(e.from, (chosen.get(e.from) ?? new Set()).add(e.side));
    if (e.side === "right") rightUsed.add(e.from);
    if (e.side === "left") leftUsed.add(e.from);
  }
  const exitOf = (pts: Point[]): ExitSide => (pts[1].y !== pts[0].y ? "bottom" : pts[1].x < pts[0].x ? "left" : "right");
  const nodeIn = (row: number, from: number, to: number) => {
    for (let c = Math.min(from, to); c <= Math.max(from, to); c++) if (taken.has(`${row}:${c}`)) return true;
    return false;
  };

  /** Jalur untuk garis yang sisi keluarnya sudah ditentukan. */
  const routeFrom = (a: NodeBox, b: NodeBox, side: ExitSide, isBack: boolean): Point[] => {
    const top: Point = { x: cx(b), y: b.y };
    if (side === "bottom") {
      const start: Point = { x: cx(a), y: a.y + a.h };
      if (isBack) {
        const x = (b.lane + 1) * laneW - backInset;
        return [start, { x: cx(a), y: chanOut(a.row) }, { x, y: chanOut(a.row) }, { x, y: cy(b) }, { x: b.x + b.w, y: cy(b) }];
      }
      if (b.row === a.row + 1) return a.lane === b.lane ? [start, top] : [start, { x: cx(a), y: chan(b.row) }, { x: cx(b), y: chan(b.row) }, top];
      const x = fwdX(b.lane);
      return [start, { x: cx(a), y: chanOut(a.row) }, { x, y: chanOut(a.row) }, { x, y: chan(b.row) }, { x: cx(b), y: chan(b.row) }, top];
    }
    const dir = side === "right" ? 1 : -1;
    const start: Point = { x: dir > 0 ? a.x + a.w : a.x, y: cy(a) };
    /* tujuan berada di arah yang dipilih dan jalannya kosong: satu siku saja */
    const toward = (b.lane - a.lane) * dir > 0;
    if (!isBack && toward && !nodeIn(a.row, a.lane + dir, b.lane) && !Array.from({ length: b.row - a.row - 1 }, (_, i) => a.row + 1 + i).some((r) => taken.has(`${r}:${b.lane}`))) {
      return [start, { x: cx(b), y: cy(a) }, top];
    }
    /* koridor di tepi lajur terluar pada arah itu */
    const lane = dir > 0 ? Math.max(a.lane, b.lane) : Math.min(a.lane, b.lane);
    const inset = isBack ? backInset : gap * 0.5;
    const x = dir > 0 ? (lane + 1) * laneW - inset : lane * laneW + inset;
    const clear = lane === a.lane || !nodeIn(a.row, a.lane + dir, lane);
    const own = dir > 0 ? (a.lane + 1) * laneW - gap * 0.5 : a.lane * laneW + gap * 0.5;
    const head = clear ? [start, { x, y: start.y }] : [start, { x: own, y: start.y }, { x: own, y: chanOut(a.row) }, { x, y: chanOut(a.row) }];
    const sideOpen = lane === b.lane || !nodeIn(b.row, b.lane + dir, lane);
    if (isBack && sideOpen) return [...head, { x, y: cy(b) }, { x: dir > 0 ? b.x + b.w : b.x, y: cy(b) }];
    return [...head, { x, y: chan(b.row) }, { x: cx(b), y: chan(b.row) }, top];
  };

  // sisi maju diproses dulu agar cabang utama yang mendapat sisi kanan
  for (const e of [...edges].sort((p, q) => Number(back.has(p.key)) - Number(back.has(q.key)))) {
    const a = nodes[e.from];
    const b = nodes[e.to];
    const isBack = back.has(e.key);
    let pts: Point[];
    const viaBottom = (x: number): Point[] => [
      { x: cx(a), y: a.y + a.h },
      { x: cx(a), y: chanOut(a.row) },
      { x, y: chanOut(a.row) },
      { x, y: chan(b.row) },
      { x: cx(b), y: chan(b.row) },
      { x: cx(b), y: b.y },
    ];
    const taking = a.type === "decision" && rightUsed.has(a.id);
    if (e.side) {
      pts = routeFrom(a, b, e.side, isBack);
    } else if (isBack) {
      // masuk dari kanan; bila sisi kanan tujuan sudah dipakai cabang keputusan, dari kiri
      const dir = rightUsed.has(b.id) && !leftUsed.has(b.id) ? -1 : 1;
      const x = dir > 0 ? (b.lane + 1) * laneW - backInset : b.lane * laneW + backInset;
      const end = { x: dir > 0 ? b.x + b.w : b.x, y: cy(b) };
      const exit = x > cx(a) ? 1 : -1;
      const sideBusy = (exit > 0 ? rightUsed : leftUsed).has(a.id);
      pts = sideBusy
        ? [{ x: cx(a), y: a.y + a.h }, { x: cx(a), y: chanOut(a.row) }, { x, y: chanOut(a.row) }, { x, y: end.y }, end]
        : [{ x: exit > 0 ? a.x + a.w : a.x, y: cy(a) }, { x, y: cy(a) }, { x, y: end.y }, end];
    } else if (a.lane === b.lane && b.row === a.row + 1) {
      pts = [{ x: cx(a), y: a.y + a.h }, { x: cx(b), y: b.y }];
    } else if (taking && b.lane >= a.lane) {
      if (b.lane > a.lane && b.row > a.row) {
        // jalur pendek: turun di celah kiri lajur tujuan, lalu masuk dari sisi kiri simbol
        const x = b.lane * laneW + gap * 0.5;
        leftUsed.add(b.id);
        pts = [{ x: cx(a), y: a.y + a.h }, { x: cx(a), y: chanOut(a.row) }, { x, y: chanOut(a.row) }, { x, y: cy(b) }, { x: b.x, y: cy(b) }];
      } else {
        pts = viaBottom(fwdX(b.lane));
      }
    } else if (sideClear(a, b)) {
      const dir = b.lane > a.lane ? 1 : -1;
      pts = [{ x: dir > 0 ? a.x + a.w : a.x, y: cy(a) }, { x: cx(b), y: cy(a) }, { x: cx(b), y: b.y }];
    } else if (a.type === "decision" && b.lane >= a.lane) {
      // cabang yang tidak lurus ke bawah keluar dari sisi kanan keputusan, lewat koridor, supaya tidak berimpit dengan cabang lain
      const x = fwdX(a.lane);
      pts = [{ x: a.x + a.w, y: cy(a) }, { x, y: cy(a) }, { x, y: chan(b.row) }, { x: cx(b), y: chan(b.row) }, { x: cx(b), y: b.y }];
    } else if (b.row === a.row + 1) {
      pts = [{ x: cx(a), y: a.y + a.h }, { x: cx(a), y: chan(b.row) }, { x: cx(b), y: chan(b.row) }, { x: cx(b), y: b.y }];
    } else {
      const fx = fwdX(b.lane);
      pts = [
        { x: cx(a), y: a.y + a.h },
        { x: cx(a), y: chanOut(a.row) },
        { x: fx, y: chanOut(a.row) },
        { x: fx, y: chan(b.row) },
        { x: cx(b), y: chan(b.row) },
        { x: cx(b), y: b.y },
      ];
    }

    const reserved = chosen.get(a.id);
    if (!e.side && reserved?.has(exitOf(pts))) {
      const free = (["right", "bottom", "left"] as const).find((s) => !reserved.has(s));
      if (free) pts = routeFrom(a, b, free, isBack);
    }

    if (a.type === "decision" && pts[0].x === a.x + a.w) rightUsed.add(a.id);
    if (a.type === "decision" && pts[0].x === a.x) leftUsed.add(a.id);

    let labelAt: Point | undefined;
    if (e.label) {
      let at: Point;
      if (pts[1].y === pts[0].y) {
        // keluar dari sisi: label menempel di dekat sudut keputusan agar jelas cabang mana
        const dir = Math.sign(pts[1].x - pts[0].x) || 1;
        at = { x: pts[0].x + dir * 18, y: pts[0].y - 6 };
      } else {
        const moved = pts.find((p) => p.x !== pts[0].x);
        const side = moved && moved.x < pts[0].x ? -1 : 1;
        at = { x: pts[0].x + side * 22, y: pts[0].y + 12 };
      }
      // geser ke bawah/atas bila menabrak label lain dari simpul yang sama
      const used = labelsOf.get(e.from) ?? [];
      const step = pts[1].y === pts[0].y ? -12 : 12;
      while (used.some((u) => Math.abs(u.x - at.x) < 30 && Math.abs(u.y - at.y) < 11)) at = { x: at.x, y: at.y + step };
      labelsOf.set(e.from, [...used, at]);
      labelAt = at;
    }
    out.push({ from: e.from, to: e.to, label: e.label, points: pts, back: isBack, labelAt, index: e.index, side: exitOf(pts), marker: e.marker, custom: e.side !== undefined || e.marker !== undefined });
  }

  return {
    width: laneW * sop.actors.length,
    height: top,
    headerHeight: headerH,
    laneWidth: laneW,
    lanes: sop.actors.map((a, i) => ({ id: a.id, name: a.name, x: i * laneW, w: laneW })),
    rows,
    nodes,
    edges: out,
  };
}

/** Apakah garis ini digambar sebagai penanda "ke N" (pilihan pengguna, atau aturan garis kembali yang jauh). */
export function isMarked(L: Pick<Layout, "nodes">, e: EdgePath, loopMarkers: boolean) {
  if (e.marker !== undefined) return e.marker;
  const a = L.nodes[e.from];
  const b = L.nodes[e.to];
  return loopMarkers && e.back && a.lane !== b.lane && Math.abs(a.row - b.row) >= 2;
}
