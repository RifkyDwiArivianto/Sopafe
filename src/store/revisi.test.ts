import { describe, expect, it } from "vitest";
import { accessOf } from "./access";
import type { DocRecord } from "./workspace";

const doc = {
  ownerId: "a", ownerDepartmentId: "d", activeDraftId: "r", shares: [{ accountId: "b", role: "Dapat melihat" }],
  drafts: [{ id: "r", sop: { status: "draft" } }], versions: [{ label: "Terbit", sop: { status: "published" } }],
} as unknown as DocRecord;
const who = (id: string, role: "staf" | "kepala-bagian" | "kepala-divisi") => accessOf(doc, { id, role, departmentId: "d", isAdmin: false });

describe("akses selama revisi", () => {
  it("pemilik tetap membuka draf; pembaca, Manager, dan Direktur hanya versi berlaku", () => {
    expect(who("a", "staf")?.level).toBe("explicit");
    expect(who("b", "staf")?.level).toBe("published");
    expect(who("m", "kepala-bagian")?.level).toBe("published");
    expect(who("x", "kepala-divisi")?.level).toBe("published");
  });
});
