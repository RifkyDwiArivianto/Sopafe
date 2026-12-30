import { needsReviewer } from "@/domain/accounts";
import type { AuditEntry, AuditKind } from "@/domain/audit";
import type { Sop } from "@/domain/sop";
import { cx } from "@/lib/files";
import { noteOf } from "./DecisionHistory";

type State = "done" | "waiting" | "rejected" | "todo";

const MARK: Record<State, { symbol: string; dot: string; text: string }> = {
  done: { symbol: "✓", dot: "bg-ok-soft text-ok", text: "text-ok" },
  waiting: { symbol: "…", dot: "bg-decision-soft text-decision", text: "text-decision" },
  rejected: { symbol: "✕", dot: "bg-danger-soft text-danger", text: "text-danger" },
  todo: { symbol: "", dot: "border border-line-strong", text: "text-muted" },
};
const KINDS: AuditKind[] = ["submitted", "approved", "published", "rejected", "withdrawn", "obsolete"];
const when = (entry?: AuditEntry) => (entry ? new Date(entry.at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "");

/** Alur persetujuan pengajuan terakhir: diajukan, diperiksa, disahkan, beserta alasan bila ditolak. Bukan log aktivitas. */
export default function ApprovalFlow({ sop, audit }: { sop: Sop; audit: AuditEntry[] }) {
  const entries = audit.filter((e) => KINDS.includes(e.kind)).sort((a, b) => a.at.localeCompare(b.at));
  const start = Math.max(0, entries.map((e) => e.kind).lastIndexOf("submitted"));
  const latest = entries.slice(start);
  const status = sop.status;
  /* draf revisi baru tidak mewarisi tanda "sudah" dari versi sebelumnya */
  const current = status !== "draft" || latest.some((e) => e.kind === "rejected" || e.kind === "withdrawn") ? latest : [];
  const find = (kind: AuditKind) => current.find((e) => e.kind === kind);
  const rejected = status === "draft" ? find("rejected") : undefined;
  const withdrawn = status === "draft" ? find("withdrawn") : undefined;
  const published = status === "published" || status === "obsolete";
  const { owner, reviewer, approver } = sop.approval;
  const hasReviewer = needsReviewer(owner?.accountId);
  const rejectedAtApproval = !!rejected && (!hasReviewer || !!find("approved"));

  const stages: { title: string; name?: string; state: State; label: string; entry?: AuditEntry }[] = [
    { title: "Diajukan", name: owner?.name, state: status !== "draft" || current.length ? "done" : "todo", label: status !== "draft" || current.length ? "Sudah diajukan" : "Belum diajukan", entry: find("submitted") },
  ];
  if (hasReviewer) {
    const passed = status === "approved" || published || rejectedAtApproval;
    const failed = !!rejected && !rejectedAtApproval;
    stages.push({
      title: "Pemeriksaan",
      name: failed ? rejected.actor : reviewer?.name,
      state: failed ? "rejected" : passed ? "done" : status === "review" ? "waiting" : "todo",
      label: failed ? "Ditolak" : passed ? "Disetujui" : status === "review" ? "Menunggu" : "Belum",
      entry: failed ? rejected : passed ? find("approved") : undefined,
    });
  }
  stages.push({
    title: "Pengesahan",
    name: rejectedAtApproval ? rejected!.actor : approver?.name,
    state: rejectedAtApproval ? "rejected" : published ? "done" : status === "approved" ? "waiting" : "todo",
    label: rejectedAtApproval ? "Ditolak" : published ? "Disahkan" : status === "approved" ? "Menunggu" : "Belum",
    entry: rejectedAtApproval ? rejected : published ? find("published") : undefined,
  });

  const revoked = status === "obsolete" ? entries.filter((e) => e.kind === "obsolete").pop() : undefined;
  const earlier = entries.filter((e) => e.kind === "rejected" && e.id !== rejected?.id);

  return (
    <div className="grid gap-5">
      <ol aria-label="Alur persetujuan">
        {stages.map((s, i) => {
          const note = s.entry ? noteOf(s.entry) : "";
          return (
            <li key={s.title} className="relative flex gap-3 pb-5 last:pb-0">
              {i < stages.length - 1 && <span aria-hidden className="absolute bottom-0 left-3.5 top-7 w-px bg-line" />}
              <span aria-hidden className={cx("grid size-7 shrink-0 place-items-center rounded-full text-sm font-bold", MARK[s.state].dot)}>{MARK[s.state].symbol}</span>
              <div className="grid min-w-0 flex-1 gap-0.5 break-words">
                <p className="text-xs text-muted">{s.title}</p>
                <p className="text-sm font-semibold">{s.name || "Belum ditetapkan"}</p>
                <p className={cx("text-xs font-semibold", MARK[s.state].text)}>
                  {s.label}
                  {s.entry && <span className="font-normal text-muted"> · {when(s.entry)}</span>}
                </p>
                {note && (
                  <p className={cx("mt-1 whitespace-pre-wrap rounded-md p-2 text-sm", s.state === "rejected" ? "bg-danger-soft text-danger" : "bg-action-soft")}>
                    {s.state === "rejected" ? "Alasan: " : "Catatan: "}
                    {note}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {withdrawn && <p className="text-sm text-muted">Pengajuan ditarik kembali oleh {withdrawn.actor} · {when(withdrawn)}</p>}
      {revoked && <p className="rounded-md bg-danger-soft p-2 text-sm text-danger">Dicabut oleh {revoked.actor} · {when(revoked)}. Alasan: {noteOf(revoked)}</p>}
      {earlier.length > 0 && (
        <section className="border-t border-line pt-3">
          <h2 className="font-sans text-sm font-semibold">Penolakan sebelumnya</h2>
          <ul className="mt-2 grid gap-2">
            {earlier.reverse().map((e) => (
              <li key={e.id} className="text-sm break-words">
                <p><b>{e.actor}</b> <span className="text-xs text-muted">· {when(e)}</span></p>
                <p className="text-danger">{noteOf(e)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
