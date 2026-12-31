import type { DocShow } from "@/domain/docView";

const OPTIONS: ["pageMarkers" | "loopMarkers", string, string][] = [
  ["pageMarkers", "Penanda antarhalaman", "Tulis ke/dari saat garis pindah halaman"],
  ["loopMarkers", "Ringkas garis kembali yang jauh", "Ganti garis panjang dengan ke/dari, juga di Prosedur"],
];

/** Pilihan garis flowchart di editor HP (di desktop ada di panel Tampilan). */
export default function LineOptions({ show, onChange }: { show: DocShow; onChange: (patch: Partial<DocShow>) => void }) {
  return (
    <details className="no-print group mb-3 rounded-lg border border-line bg-surface text-sm">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-3 font-semibold [&::-webkit-details-marker]:hidden">
        Garis flowchart
        <span aria-hidden className="text-lg text-muted group-open:rotate-90">›</span>
      </summary>
      <div className="divide-y divide-line border-t border-line">
        {OPTIONS.map(([key, label, hint]) => (
          <label key={key} className="flex min-h-12 cursor-pointer items-center gap-3 px-3 py-2">
            <span className="min-w-0 flex-1">
              <span className="block">{label}</span>
              <span className="block text-xs text-muted">{hint}</span>
            </span>
            <input type="checkbox" className="h-5 w-5 shrink-0" checked={show[key]} onChange={(e) => onChange({ [key]: e.target.checked })} />
          </label>
        ))}
      </div>
    </details>
  );
}
