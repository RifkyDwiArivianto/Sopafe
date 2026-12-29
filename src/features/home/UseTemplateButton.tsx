"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { canCreateSop } from "@/domain/accounts";
import { saveSop } from "@/store/persistence";
import { useSession } from "@/store/useSession";
import { getTemplate, instantiate } from "@/templates";

export default function UseTemplateButton({ slug }: { slug: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const { account } = useSession();
  /* null = belum diketahui, supaya tombol tidak sempat muncul di layar kecil */
  const [narrow, setNarrow] = useState<boolean | null>(null);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 1023.98px)");
    const update = () => setNarrow(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const use = async () => {
    const t = getTemplate(slug);
    if (!t) return;
    const sop = instantiate(t);
    try {
      await saveSop(sop);
      router.push(`/editor/${encodeURIComponent(sop.id)}`);
    } catch {
      setError("Penyimpanan browser tidak bisa dibuka, jadi dokumen belum bisa dibuat. Coba di jendela non-privat.");
    }
  };
  if (account && !canCreateSop(account)) return <p className="text-muted">Direktur dan admin tidak membuat SOP.</p>;
  if (narrow === null) return null;
  if (narrow) return <p className="text-muted">Template hanya bisa dipakai di komputer atau layar lebih lebar.</p>;
  return (
    <div>
      <button className="btn btn-primary" onClick={use}>Pakai template ini</button>
      {error && <p role="alert" className="mt-3 max-w-prose text-danger">{error}</p>}
    </div>
  );
}
