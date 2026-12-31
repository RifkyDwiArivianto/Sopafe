import { useState } from "react";
import { partitionIssues, type Issue } from "@/domain/validate";
import { cx } from "@/lib/files";

interface Props {
  issues: Issue[];
  onGo: (issue: Issue) => void;
  /** true saat pengguna menekan Cetak tetapi masih ada masalah */
  confirming: boolean;
  onPrintAnyway: () => void;
  onDismiss: () => void;
}

/** Pemeriksaan kelengkapan di editor HP: satu baris ringkas yang bisa dibuka, supaya dokumen langsung terlihat. */
export default function ValidationPanel({ issues, onGo, confirming, onPrintAnyway, onDismiss }: Props) {
  const { publishErrors, auditSuggestions } = partitionIssues(issues);
  const [open, setOpen] = useState(false);

  if (issues.length === 0) {
    return (
      <p role="status" className="no-print mb-3 flex items-center gap-2 text-sm text-ok">
        <span aria-hidden className="inline-block h-2 w-2 shrink-0 rounded-full bg-ok" />
        Pemeriksaan kelengkapan: tidak ada masalah. Siap dicetak.
      </p>
    );
  }

  const summary = [
    publishErrors.length > 0 && `${publishErrors.length} wajib`,
    auditSuggestions.length > 0 && `${auditSuggestions.length} saran`,
  ].filter(Boolean).join(" · ");

  const renderGroup = (title: string, items: Issue[], isError: boolean) => {
    if (items.length === 0) return null;
    return (
      <div className={cx("border-l-4", isError ? "border-l-danger" : "border-l-decision")}>
        <h3 className={cx("px-3 pt-2 text-xs font-semibold", isError ? "text-danger" : "text-decision")}>{title}</h3>
        <ul className="divide-y divide-line">
          {items.map((i, k) => {
            const target = !!(i.stepId || i.field || i.section);
            const text = <span className="min-w-0 flex-1">{i.message}</span>;
            return (
              <li key={`${i.code}-${k}`}>
                {target ? (
                  <button type="button" className="flex min-h-11 w-full items-center gap-2 px-3 py-2 text-left" onClick={() => onGo(i)}>
                    {text}
                    <span aria-hidden className="text-lg text-action">›</span>
                  </button>
                ) : (
                  <p className="px-3 py-2">{text}</p>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    );
  };

  return (
    <section aria-label="Pemeriksaan kelengkapan" className="no-print mb-3 overflow-hidden rounded-lg border border-line bg-surface text-sm">
      <h2>
        <button type="button" className="flex min-h-12 w-full items-center gap-3 px-3 text-left" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          <span aria-hidden className={cx("h-2.5 w-2.5 shrink-0 rounded-full", publishErrors.length > 0 ? "bg-danger" : "bg-decision")} />
          <span className="min-w-0 flex-1">
            <span className="sr-only">Pemeriksaan kelengkapan: </span>
            <span className="font-semibold">{summary}</span>
          </span>
          <span className="text-action">{open ? "Tutup" : "Lihat"}</span>
        </button>
      </h2>

      {confirming && (
        <div className="grid gap-2 border-t border-line bg-decision-soft p-3" role="group" aria-label="Lanjutkan mencetak?">
          <p>{publishErrors.length > 0 ? "Syarat wajib belum lengkap." : "Masih ada saran yang belum dipenuhi."} Tetap cetak?</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="btn" onClick={() => { setOpen(true); onDismiss(); }}>Perbaiki dulu</button>
            <button type="button" className="btn btn-primary" onClick={onPrintAnyway}>Cetak tetap</button>
          </div>
        </div>
      )}

      {open && (
        <div className="divide-y divide-line border-t border-line">
          {renderGroup("Wajib sebelum diajukan", publishErrors, true)}
          {renderGroup("Saran untuk audit (tidak menghalangi cetak)", auditSuggestions, false)}
        </div>
      )}
    </section>
  );
}
