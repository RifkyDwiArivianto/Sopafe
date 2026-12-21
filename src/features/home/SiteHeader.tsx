import Link from "next/link";
import { LogoMark } from "../brand/Logo";

/** Tanda merek Sopafe. `onDark` memakai warna putih untuk latar gelap (sidebar). */
export function BrandMark({ onDark = false }: { onDark?: boolean }) {
  return <LogoMark className="h-7 w-auto shrink-0" style={{ color: onDark ? "#fff" : "var(--color-ink)" }} />;
}

export default function SiteHeader({ asLink = false }: { asLink?: boolean }) {
  const name = <span className="text-xl font-semibold tracking-tight">Sopafe</span>;
  return (
    <div className="flex items-center gap-2.5 border-b border-line-strong pb-3">
      <BrandMark />
      {asLink ? <Link href="/">{name}</Link> : <p>{name}</p>}
    </div>
  );
}
