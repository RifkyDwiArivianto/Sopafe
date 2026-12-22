"use client";

import { IconSliders } from "./icons";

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

/** Blok pengguna di kiri bawah sidebar. Sekali klik langsung membuka Pengaturan. */
export default function UserMenu({ variant, initials, name, unit, onOpenSettings }: UserMenuProps) {
  if (variant === "rail") {
    return (
      <button
        type="button"
        className="sb-av"
        onClick={onOpenSettings}
        aria-label="Pengaturan"
        title={`Pengaturan · ${name}`}
        style={{ width: 34, height: 34, background: "var(--sel)", color: "#fff", cursor: "pointer" }}
      >
        {initials}
      </button>
    );
  }

  return (
    <button type="button" className="sb-ur" onClick={onOpenSettings} aria-label="Pengaturan">
      <span className="sb-av">{initials}</span>
      <span className="sb-un">
        <b>{name}</b>
        <small>{unit}</small>
      </span>
      <span className="sb-ib" aria-hidden="true">
        <IconSliders />
      </span>
    </button>
  );
}