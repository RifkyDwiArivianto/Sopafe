import { DOC_STATUS_LABEL, type DocStatus } from "@/domain/sop";
import { cx } from "@/lib/files";

/** Satu aturan warna status untuk HP dan desktop. */
const TONE: Record<DocStatus, string> = {
  draft: "bg-head text-muted",
  review: "bg-decision-soft text-decision",
  approved: "bg-decision-soft text-decision",
  published: "bg-ok-soft text-ok",
  obsolete: "bg-danger-soft text-danger",
};

export const STATUS_DOT: Record<DocStatus, string> = {
  draft: "bg-line-strong",
  review: "bg-[#d98a00]",
  approved: "bg-[#d98a00]",
  published: "bg-ok",
  obsolete: "bg-danger",
};

export default function StatusBadge({ status, label }: { status: DocStatus; label?: string }) {
  return <span className={cx("justify-self-start whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold", TONE[status])}>{label ?? DOC_STATUS_LABEL[status]}</span>;
}
