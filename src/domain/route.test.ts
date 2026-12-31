import { describe, expect, it } from "vitest";
import { isMarked, layout, type Layout } from "./layout";
import { setBranch, setRoute } from "./ops";
import { BranchSchema, EXIT_SIDES, type Sop } from "./sop";
import { build } from "./testing";
import { instantiate, TEMPLATES } from "../templates";

const edge = (l: Layout, from: string, index: number) => l.edges.find((e) => e.from === from && e.index === index)!;

function orthogonal(l: Layout) {
  for (const e of l.edges) {
    for (let i = 1; i < e.points.length; i++) {
      const [p, q] = [e.points[i - 1], e.points[i]];
      expect(p.x === q.x || p.y === q.y, `${e.from}->${e.to} miring`).toBe(true);
    }
    for (const p of e.points) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(l.width);
    }
  }
}

const sample = () =>
  build(["A", "B", "C"], [
    ["s", "start", 0, ["p"]],
    ["p", "process", 1, ["d"]],
    ["d", "decision", 2, [["e", "Ya"], ["p", "Tidak"]]],
    ["e", "end", 0, []],
  ]);

describe("pengaturan garis flowchart", () => {
  it("sisi keluar pilihan dipakai, dan cabang otomatis tidak menumpanginya", () => {
    for (const index of [0, 1]) {
      for (const side of EXIT_SIDES) {
        const l = layout(setRoute(sample(), "d", index, { side }));
        expect(edge(l, "d", index).side).toBe(side);
        expect(edge(l, "d", 1 - index).side).not.toBe(side);
        orthogonal(l);
      }
    }
  });

  it("semua sisi pada semua cabang template tetap ortogonal dan di dalam gambar", () => {
    for (const t of TEMPLATES) {
      const sop: Sop = instantiate(t);
      for (const s of sop.steps) {
        s.next.forEach((n, i) => {
          if (!n.to) return;
          for (const side of EXIT_SIDES) {
            for (const onePerRow of [false, true]) orthogonal(layout(setRoute(sop, s.id, i, { side }), { onePerRow }));
          }
        });
      }
    }
  });

  it("penanda pilihan mengalahkan aturan dokumen, ke dua arah", () => {
    const on = layout(setRoute(sample(), "s", 0, { marker: true }));
    expect(isMarked(on, edge(on, "s", 0), false)).toBe(true);
    const off = layout(setRoute(sample(), "d", 1, { marker: false }));
    expect(isMarked(off, edge(off, "d", 1), true)).toBe(false);
  });

  it("kembali ke otomatis menghapus pilihan; ganti tujuan juga", () => {
    const set = setRoute(sample(), "d", 1, { side: "left", marker: true });
    expect(BranchSchema.parse(set.steps[2].next[1])).toMatchObject({ side: "left", marker: true }); // tidak terbuang saat disimpan
    expect(setRoute(set, "d", 1, null).steps[2].next[1]).toEqual({ to: "p", label: "Tidak" });
    expect(setBranch(set, "d", 1, { label: "Ulangi" }).steps[2].next[1].side).toBe("left");
    expect(setBranch(set, "d", 1, { to: "s" }).steps[2].next[1]).toEqual({ to: "s", label: "Tidak" });
  });
});
