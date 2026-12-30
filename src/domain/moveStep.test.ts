import { describe, expect, it } from "vitest";
import { blankStep, canMoveStep, moveStep } from "./ops";
import type { Sop, Step, StepType } from "./sop";

const step = (id: string, type: StepType, ...to: string[]): Step => ({ ...blankStep(type, "x"), id, next: to.map((t) => ({ to: t })) });
const sop = (...steps: Step[]) => ({ steps }) as unknown as Sop;
const flow = (s: Sop) => s.steps.map((x) => `${x.id}>${x.next.map((n) => n.to).join("|")}`);

describe("moveStep", () => {
  const base = sop(step("m", "start", "a"), step("a", "process", "b"), step("b", "process", "z"), step("z", "end"));

  it("menukar dua langkah berurutan dan menyambung ulang panah", () => {
    expect(flow(moveStep(base, "b", -1))).toEqual(["m>b", "b>a", "a>z", "z>"]);
    expect(flow(moveStep(base, "a", 1))).toEqual(["m>b", "b>a", "a>z", "z>"]);
  });

  it("tidak memindahkan melewati Mulai atau Selesai", () => {
    expect(canMoveStep(base, "a", -1)).toBe(false);
    expect(canMoveStep(base, "b", 1)).toBe(false);
    expect(moveStep(base, "a", -1)).toBe(base);
  });

  it("tidak memindahkan langkah yang juga dituju dari cabang lain", () => {
    const s = sop(step("d", "decision", "a", "b"), step("a", "process", "b"), step("b", "process"));
    expect(canMoveStep(s, "b", -1)).toBe(false);
  });
});
