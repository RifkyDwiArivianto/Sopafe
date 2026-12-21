import { REQUIRED_META } from "@/domain/validate";
import type { SopMeta } from "@/domain/sop";

/** Penanda wajib (tanda bintang merah; teks "wajib diisi" untuk pembaca layar) atau Opsional di samping label, memakai daftar yang sama dengan validasi pengajuan. */
export function ReqMark({ field, optionalText = "Opsional" }: { field: Exclude<keyof SopMeta, "recordingRecords">; optionalText?: string }) {
  const required = REQUIRED_META.some((m) => m.key === field);
  if (required) {
    return (
      <>
        <span aria-hidden title="Wajib diisi" className="ml-0.5 font-bold text-danger">*</span>
        <span className="sr-only"> (wajib diisi)</span>
      </>
    );
  }
  return <span className="ml-1.5 text-xs text-muted">{optionalText}</span>;
}
