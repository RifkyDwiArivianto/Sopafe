"use client";

import { useState } from "react";
import { accountById, allAccounts, canCreateSop, isInactiveAccount } from "@/domain/accounts";
import { initialsOf, type ShareRole } from "@/store/workspace";
import type { PopoversProps } from "./types";

/* ---------- 4. Bagikan Dialog ---------- */
export default function ShareDialog({ currentSopTitle, accountName, accountId, doc, onClose, onAddShare, onChangeShareRole, onRemoveShare }: PopoversProps) {
  const [query, setQuery] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [role, setRole] = useState<Exclude<ShareRole, "Pemilik">>("Dapat melihat");
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");
  const ownerName = doc?.ownerName || accountName || "Pemilik";
  const shares = (doc?.shares ?? []).filter((share) => share.role !== "Pemilik");
  const sharedIds = new Set(shares.map((share) => share.accountId).filter(Boolean));

  const candidates = allAccounts()
    .filter((a) => a.id !== doc?.ownerId && a.id !== accountId && !sharedIds.has(a.id) && !a.isAdmin)
    .filter((a) => `${a.name} ${a.title}`.toLowerCase().includes(query.trim().toLowerCase()))
    .slice(0, 6);

  /* Direktur hanya melihat dan berkomentar; pilihan "menyunting" tidak berlaku untuknya */
  const roleFor = (id: string) => {
    const target = accountById(id);
    return target && !canCreateSop(target) ? "Dapat melihat" : role;
  };

  /* Akses otomatis yang tidak muncul di daftar berbagi: Manager departemen pemilik membaca semua SOP departemennya. Admin selalu punya akses, jadi tidak ditampilkan. */
  const autoReaders = allAccounts().filter((a) => a.role === "kepala-bagian" && !!doc?.ownerDepartmentId && a.departmentId === doc.ownerDepartmentId && a.id !== doc.ownerId && !sharedIds.has(a.id));

  const add = (recipient: string) => {
    if (!recipient || recipient === doc?.ownerId || recipient === accountId || sharedIds.has(recipient)) return;
    onAddShare(recipient, roleFor(recipient));
    setQuery("");
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopyState("copied");
      window.setTimeout(() => setCopyState("idle"), 2500);
    } catch {
      setCopyState("error");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Bagikan ${currentSopTitle || "SOP tanpa judul"}`}
      className="pop-card"
      style={{
        left: "50%",
        top: "50%",
        transform: "translate(-50%, -50%)",
        width: 440,
        padding: 18,
        gap: 10,
      }}
    >
      <b className="text-base">Bagikan akses ke &ldquo;{currentSopTitle || "SOP tanpa judul"}&rdquo;</b>
      <p className="text-xs text-muted">
        Pilih siapa yang bisa melihat atau menyunting SOP ini. Hanya akun yang terdaftar yang bisa diberi akses.
      </p>
      <div className="grid gap-1.5">
        <div className="flex gap-1.5">
          <div className="min-w-0 flex-1">
            <label className="label" htmlFor="share-search">Cari orang</label>
            <input id="share-search" type="search" className="field" placeholder="Nama atau jabatan" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" />
          </div>
          <div>
            <label className="label" htmlFor="share-role">Hak akses</label>
            <select id="share-role" className="field" value={role} onChange={(e) => setRole(e.target.value as Exclude<ShareRole, "Pemilik">)}>
              <option value="Dapat menyunting">Dapat menyunting</option>
              <option value="Dapat melihat">Dapat melihat</option>
            </select>
          </div>
        </div>
        {query.trim() !== "" && (
          <ul aria-label="Hasil pencarian orang" className="max-h-40 overflow-y-auto rounded-md border border-line">
            {candidates.length === 0 && <li className="p-2 text-xs text-muted">Tidak ada akun yang cocok dengan &ldquo;{query.trim()}&rdquo; atau semuanya sudah punya akses.</li>}
            {candidates.map((account) => (
              <li key={account.id} className="flex items-center gap-2 border-b border-line p-2 last:border-b-0">
                <span className="min-w-0 flex-1 truncate text-sm">{account.name} <span className="text-xs text-muted">· {account.title}</span></span>
                {roleFor(account.id) !== role && <span className="text-xs text-muted">hanya melihat</span>}
                <button type="button" className="btn btn-sm" onClick={() => add(account.id)}>Tambah</button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="pt-1 text-xs text-muted">Yang memiliki akses</div>
      <div className="max-h-48 overflow-y-auto">
        <div className="pop-row">
          <span className="sb-av">{initialsOf(ownerName)}</span>
          <span className="min-w-0 flex-1 truncate font-medium">{ownerName}</span>
          <span className="pop-m">Pemilik</span>
        </div>
        {autoReaders.map((a) => (
          <div key={a.id} className="pop-row">
            <span className="sb-av">{initialsOf(a.name)}</span>
            <span className="min-w-0 flex-1 truncate font-medium">{a.name} <span className="text-xs font-normal text-muted">· {a.title}</span></span>
            <span className="pop-m" title="Manager membaca semua SOP di departemennya. Aksesnya tidak bisa dicabut dari sini.">Otomatis</span>
          </div>
        ))}
        {shares.map((s) => (
          <div key={s.id} className="pop-row">
            <span className="sb-av">{s.initials}</span>
            <span className="min-w-0 flex-1 leading-tight" title={s.name}>
              <span className="block truncate font-medium">{s.name}</span>
              <span className="block truncate text-xs text-muted">
                {accountById(s.accountId)?.title}
                {s.accountId && isInactiveAccount(s.accountId) && " · nonaktif"}
              </span>
            </span>
            <div className="ml-auto flex items-center gap-1">
              {(() => {
                const target = accountById(s.accountId);
                return target && !canCreateSop(target) ? (
                  <span className="w-36 px-1.5 text-xs text-muted" title="Direktur hanya bisa melihat dan berkomentar">Dapat melihat</span>
                ) : (
                  <select
                    aria-label={`Peran untuk ${s.name}`}
                    className="h-7 w-36 rounded border border-line bg-white px-1.5 text-xs text-muted"
                    value={s.role}
                    onChange={(e) => onChangeShareRole(s.id, e.target.value as Exclude<ShareRole, "Pemilik">)}
                  >
                    <option value="Dapat menyunting">Dapat menyunting</option>
                    <option value="Dapat melihat">Dapat melihat</option>
                  </select>
                );
              })()}
              {confirmId === s.id && (
                <button type="button" className="btn text-xs" onClick={() => setConfirmId(null)}>Batal</button>
              )}
              <button
                type="button"
                className="btn btn-remove"
                aria-label={confirmId === s.id ? `Ya, hapus akses ${s.name}` : `Hapus akses ${s.name}`}
                onClick={() => {
                  if (confirmId !== s.id) return setConfirmId(s.id);
                  setConfirmId(null);
                  onRemoveShare(s.id);
                }}
              >
                {confirmId === s.id ? "Ya, hapus" : "Hapus"}
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2 pt-1">
        <button type="button" className="btn text-xs" onClick={copyLink}>
          {copyState === "copied" ? "Alamat disalin" : "Salin tautan"}
        </button>
        <button type="button" className="btn btn-primary ml-auto text-xs" onClick={onClose}>
          Selesai
        </button>
      </div>
      {copyState === "error" && <p role="status" className="text-xs text-danger">Alamat tidak dapat disalin otomatis. Salin alamat dari bilah alamat browser.</p>}
    </div>
  );
}
