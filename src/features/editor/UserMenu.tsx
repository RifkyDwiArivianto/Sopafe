"use client";

import { useEffect, useRef, useState } from "react";
import { IconMore } from "./icons";

interface UserMenuProps {
  /** "full": blok nama di sidebar terbuka; "rail": hanya avatar di sidebar yang diciutkan. */
  variant: "full" | "rail";
  initials: string;
  name: string;
  unit: string;
  onOpenSettings: () => void;
  onOpenGuide: () => void;
  onLogout: () => void | Promise<void>;
}

/**
 * Menu pengguna di kiri bawah sidebar: Pengaturan, Panduan penggunaan, dan Keluar.
 * Kartunya memakai posisi fixed (seperti popover lain) supaya tidak terpotong sidebar.
 */
export default function UserMenu({ variant, initials, name, unit, onOpenSettings, onOpenGuide, onLogout }: UserMenuProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ left: number; bottom: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const firstRef = useRef<HTMLButtonElement>(null);

  const toggle = () => {
    if (open) {
      setOpen(false);
      return;
    }
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      setPos(
        variant === "rail"
          ? { left: rect.right + 8, bottom: Math.max(12, window.innerHeight - rect.bottom) }
          : { left: Math.max(12, rect.left), bottom: window.innerHeight - rect.top + 8 },
      );
    }
    setOpen(true);
  };

  useEffect(() => {
    if (open) firstRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const run = (action: () => void | Promise<void>) => () => {
    setOpen(false);
    void action();
  };

  return (
    <>
      {variant === "rail" ? (
        <button
          ref={triggerRef}
          type="button"
          className="sb-av"
          onClick={toggle}
          aria-label="Menu pengguna"
          aria-haspopup="true"
          aria-expanded={open}
          title="Menu pengguna"
          style={{ width: 34, height: 34, background: "var(--sel)", color: "#fff", cursor: "pointer" }}
        >
          {initials}
        </button>
      ) : (
        <button
          ref={triggerRef}
          type="button"
          className="sb-ur"
          onClick={toggle}
          aria-label="Menu pengguna"
          aria-haspopup="true"
          aria-expanded={open}
        >
          <span className="sb-av">{initials}</span>
          <span className="sb-un">
            <b>{name}</b>
            <small>{unit}</small>
          </span>
          <span className="sb-ib" aria-hidden="true">
            <IconMore />
          </span>
        </button>
      )}
      {open && pos && (
        <>
          <button type="button" className="pop-scrim transparent" tabIndex={-1} aria-label="Tutup menu pengguna" onClick={() => setOpen(false)} />
          <div role="group" aria-label="Menu pengguna" className="pop-card" style={{ left: pos.left, bottom: pos.bottom, width: 248 }}>
            {/* nama dan unit sudah terlihat di tombol pemicu; di sidebar yang diciutkan hanya avatar yang tampak, jadi di sana tetap ditampilkan */}
            {variant === "rail" && (
              <div className="border-b border-line px-3 py-2">
                <p className="truncate text-sm font-semibold">{name}</p>
                <p className="truncate text-xs text-muted">{unit}</p>
              </div>
            )}
            <div className="py-1">
              <button ref={firstRef} type="button" className="pop-row" onClick={run(onOpenSettings)}>Pengaturan</button>
              <button type="button" className="pop-row" onClick={run(onOpenGuide)}>Panduan penggunaan</button>
              <button type="button" className="pop-row" onClick={run(onLogout)}>Keluar dari akun</button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
