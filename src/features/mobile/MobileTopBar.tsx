"use client";

import Link from "next/link";
import { useState } from "react";
import { IconMore } from "../editor/icons";

export interface MenuItem {
  label: string;
  onClick: () => void;
}

/** Bilah atas HP, dipakai editor dan mode baca: kembali, judul, komentar, menu. */
export default function MobileTopBar({ title, subtitle, comments, onComments, menu }: {
  title: string;
  subtitle: React.ReactNode;
  comments: number;
  onComments: () => void;
  menu: MenuItem[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <header className="no-print sticky top-0 z-20 flex h-14 items-center gap-1 border-b border-line bg-surface px-2">
      <Link href="/" className="grid size-11 shrink-0 place-items-center text-2xl" aria-label="Kembali ke daftar SOP">‹</Link>
      <div className="min-w-0 flex-1">
        <h1 className="truncate font-sans text-base font-semibold">{title}</h1>
        <p className="truncate text-xs text-muted">{subtitle}</p>
      </div>
      <button type="button" className="grid size-11 shrink-0 place-items-center" aria-label={comments > 0 ? `Komentar (${comments} baru)` : "Komentar"} onClick={onComments}>
        <span className="relative">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden><path d="M4 5h16v11H9l-5 4z" /></svg>
          {comments > 0 && (
            <span className="absolute -right-2 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-action px-1 text-[10px] font-bold leading-none text-white ring-2 ring-surface">{comments > 99 ? "99+" : comments}</span>
          )}
        </span>
      </button>
      <div className="relative" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
        <button type="button" data-drafts-trigger className="grid size-11 place-items-center" aria-label="Menu lainnya" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          <IconMore />
        </button>
        {open && (
          <>
            <button type="button" aria-label="Tutup menu" tabIndex={-1} className="fixed inset-0 z-30 cursor-default" onClick={() => setOpen(false)} />
            <div className="absolute right-0 top-full z-40 w-60 rounded-xl border border-line bg-surface p-2 shadow-lg">
              {menu.map((m) => (
                <button key={m.label} type="button" className="pop-row min-h-11 text-sm" onClick={() => { setOpen(false); m.onClick(); }}>{m.label}</button>
              ))}
            </div>
          </>
        )}
      </div>
    </header>
  );
}
