"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { cx } from "@/lib/files";
import { DOC_STATUS_LABEL } from "@/domain/sop";
import { accountById } from "@/domain/accounts";
import { accessOf, filesRootLabel, pendingDecisionBy, visibleRootFolderIds } from "@/store/access";
import { docStatusOf, formatRelativeDate, type DocRecord } from "@/store/workspace";
import { IconBack, IconChevron, IconClock, IconClose, IconFile, IconFolder, IconPeople, IconPlus, IconSearch } from "../icons";
import type { PopoversProps } from "./types";

/** Dibagikan KE akun ini oleh pemilik lain (bukan yang dibagikan olehnya). */
const isSharedWith = (doc: DocRecord, accountId: string) => doc.ownerId !== accountId && doc.shares.some((share) => share.accountId === accountId);

/* ---------- 1. Berkas Popup ---------- */
export default function FilesPopover({
  filesAnchorRef,
  workspace,
  currentSopId,
  accountId,
  onClose,
  onOpenSop,
  onCreateSop,
  canCreate,
  canCreateFolder,
  onCreateFolder,
}: PopoversProps) {
  const currentDoc = workspace.docs[currentSopId];
  const initialPath = useMemo(() => {
    if (!currentDoc?.folderId) return [];
    const chain: string[] = [];
    let cur: string | null = currentDoc.folderId;
    const guard = new Set<string>();
    while (cur && !guard.has(cur)) {
      guard.add(cur);
      const f = workspace.folders.find((x) => x.id === cur);
      if (!f) break;
      chain.unshift(f.id);
      cur = f.parentId;
    }
    return chain;
  }, [currentDoc?.folderId, workspace.folders]);

  const [path, setPath] = useState<(string | "__recent" | "__shared" | "__pending")[]>(initialPath);
  const [query, setQuery] = useState("");
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [folderName, setFolderName] = useState("");
  const [folderError, setFolderError] = useState("");
  const nfRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (creatingFolder) nfRef.current?.focus();
  }, [creatingFolder]);

  const cur = path[path.length - 1] ?? null;
  const isCollection = cur === "__recent" || cur === "__shared" || cur === "__pending";
  const viewer = accountById(accountId) ?? null;
  const rootLabel = filesRootLabel(workspace, viewer);
  /* Semua SOP yang boleh dibuka akun ini (departemen sendiri, yang dibagikan, dan yang terbit); server sudah menyaringnya, aksesnya dicek lagi di sini */
  const allDocs = useMemo(
    () => Object.values(workspace.docs).filter((doc) =>
      viewer ? !!accessOf(doc, viewer) : doc.ownerId === accountId || doc.shares.some((share) => share.accountId === accountId),
    ),
    [accountId, viewer, workspace.docs],
  );

  const countInFolder = (folderId: string): number => {
    const direct = allDocs.filter((d) => d.folderId === folderId).length;
    const children = workspace.folders.filter((f) => f.parentId === folderId);
    return direct + children.reduce((acc, ch) => acc + countInFolder(ch.id), 0);
  };

  const recentDocs = useMemo(
    () => [...allDocs].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [allDocs],
  );
  /* dibagikan KE saya oleh orang di departemen lain; rekan satu departemen sudah tampil di folder departemen */
  const isSharedToMe = (doc: DocRecord) => isSharedWith(doc, accountId);
  const sharedDocs = useMemo(() => allDocs.filter((doc) => isSharedWith(doc, accountId) && doc.ownerDepartmentId !== (viewer?.departmentId ?? null)), [accountId, allDocs, viewer?.departmentId]);
  const pendingDocs = useMemo(() => allDocs.filter((doc) => pendingDecisionBy(doc)?.accountId === accountId), [accountId, allDocs]);

  const qLower = query.trim().toLowerCase();
  const visibleRoots = visibleRootFolderIds(workspace, viewer, countInFolder);
  const rootFolders = workspace.folders.filter((f) => f.parentId === null && visibleRoots.has(f.id));
  const currentSubfolders = cur && !isCollection ? workspace.folders.filter((f) => f.parentId === cur) : [];
  const currentDocs = cur === "__recent"
    ? recentDocs
    : cur === "__shared"
      ? sharedDocs
      : cur === "__pending"
        ? pendingDocs
        : cur
          ? allDocs.filter((d) => d.folderId === cur)
          : [];

  const filteredFolders = (cur ? currentSubfolders : rootFolders).filter((f) =>
    qLower ? f.name.toLowerCase().includes(qLower) : true,
  );
  const filteredDocs = (qLower && !cur ? allDocs : currentDocs).filter((d) =>
    qLower ? (d.title || "SOP tanpa judul").toLowerCase().includes(qLower) : true,
  );

  const submitFolder = () => {
    const trimmed = folderName.trim();
    if (!trimmed) {
      nfRef.current?.focus();
      return;
    }
    const ok = onCreateFolder(cur && !isCollection ? cur : null, trimmed);
    if (!ok) {
      setFolderError("Nama folder sudah ada.");
      nfRef.current?.focus();
      return;
    }
    setFolderName("");
    setFolderError("");
    setCreatingFolder(false);
  };

  const folderLabel = (id: string) => {
    if (id === "__recent") return "Terbaru";
    if (id === "__shared") return "Dari departemen lain";
    if (id === "__pending") return "Menunggu keputusan Anda";
    return workspace.folders.find((f) => f.id === id)?.name ?? "Folder";
  };

  const longPath = path.length > 3;
  const shownPath = longPath ? path.slice(-2) : path;
  const offset = path.length - shownPath.length;

  /* posisi: tepat di bawah tombol Berkas, rata kiri dengan tombol, dijaga agar tidak keluar layar */
  const rect = filesAnchorRef?.current?.getBoundingClientRect();
  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const left = rect ? Math.max(12, Math.min(rect.left, vw - 380 - 12)) : 12;
  const top = rect ? Math.round(rect.bottom + 8) : 56;

  return (
    <div
      role="dialog"
      aria-label="Berkas SOP"
      className="pop-card"
      style={{
        left,
        top,
        width: 380,
        height: 450,
        maxHeight: `calc(100vh - ${top}px - 12px)`,
        padding: 10,
      }}
    >
      {/* Header / Breadcrumb */}
      {cur ? (
        <div className="flex h-8.5 items-center gap-0.5">
          <button
            type="button"
            className="grid h-7 w-7 place-items-center rounded-lg border-0 bg-transparent text-ink hover:bg-[#eef1f6]"
            aria-label="Kembali"
            onClick={() => {
              setPath((p) => p.slice(0, -1));
              setCreatingFolder(false);
            }}
          >
            <IconBack />
          </button>
          <button
            type="button"
            className="rounded-md border-0 bg-transparent px-1.5 py-1 text-xs font-medium text-muted hover:bg-[#eef1f6]"
            onClick={() => {
              setPath([]);
              setCreatingFolder(false);
            }}
          >
            {rootLabel}
          </button>
          {longPath && (
            <>
              <span aria-hidden className="text-muted"><IconChevron dir="right" size={12} /></span>
              <button
                type="button"
                className="rounded-md border-0 bg-transparent px-1.5 py-1 text-xs text-muted hover:bg-[#eef1f6]"
                aria-label="Folder di atasnya"
                onClick={() => setPath((p) => p.slice(0, offset))}
              >
                …
              </button>
            </>
          )}
          {shownPath.map((id, idx) => {
            const isLast = idx === shownPath.length - 1;
            return (
              <span key={id} className="flex items-center gap-0.5">
                <span aria-hidden className="text-muted"><IconChevron dir="right" size={12} /></span>
                <button
                  type="button"
                  className={cx(
                    "max-w-[110px] truncate rounded-md border-0 bg-transparent px-1.5 py-1 text-xs hover:bg-[#eef1f6]",
                    isLast ? "font-bold text-ink" : "text-muted",
                  )}
                  onClick={() => setPath((p) => p.slice(0, offset + idx + 1))}
                  title={folderLabel(id)}
                >
                  {folderLabel(id)}
                </button>
              </span>
            );
          })}
        </div>
      ) : (
        <div className="flex h-8.5 items-center px-2">
          <b className="text-sm">{rootLabel}</b>
          <span className="ml-auto text-xs text-muted">{allDocs.length} SOP</span>
        </div>
      )}

      {/* Search */}
      <div className="my-1 flex h-8.5 items-center gap-2 rounded-lg bg-[#f1f4f9] px-2.5 text-muted">
        <IconSearch />
        <input
          type="search"
          aria-label={cur ? `Cari di ${folderLabel(cur)}` : `Cari di ${rootLabel}`}
          placeholder={cur ? `Cari di ${folderLabel(cur)}` : `Cari di ${rootLabel}`}
          className="min-w-0 flex-1 border-0 bg-transparent text-xs text-ink outline-none placeholder:text-muted"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {/* Content */}
      <div className="min-h-0 flex-1 overflow-y-auto py-1">
        {creatingFolder && (
          <div className="mb-1 rounded-lg bg-action-soft p-1.5">
            <div className="flex items-center gap-2">
              <span className="text-ink"><IconFolder /></span>
              <input
                ref={nfRef}
                aria-label="Nama folder baru"
                placeholder="Nama folder baru"
                className="h-7 min-w-0 flex-1 rounded-md border-0 bg-white px-2 text-xs text-ink shadow-[0_0_0_2px_var(--color-action)] outline-none"
                value={folderName}
                onChange={(e) => {
                  setFolderName(e.target.value);
                  setFolderError("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    submitFolder();
                  }
                  if (e.key === "Escape") {
                    setCreatingFolder(false);
                    setFolderError("");
                  }
                }}
              />
              <button
                type="button"
                className="h-7 rounded-md border-0 px-2.5 text-xs font-semibold text-white"
                style={{ background: "var(--color-action)" }}
                onClick={submitFolder}
              >
                Buat
              </button>
              <button
                type="button"
                aria-label="Batal"
                className="grid h-7 w-7 place-items-center rounded-md border-0 bg-white/70 text-ink hover:bg-white"
                onClick={() => {
                  setCreatingFolder(false);
                  setFolderError("");
                }}
              >
                <IconClose />
              </button>
            </div>
            {folderError && <p className="mt-1 pl-6 text-xs text-danger">{folderError}</p>}
          </div>
        )}

        {!cur && !qLower && (
          <>
            <div className="px-3 pb-0.5 pt-1 text-xs text-muted">Koleksi</div>
            <button type="button" className="pop-row" onClick={() => setPath(["__recent"])}>
              <IconClock />
              <span>Terbaru</span>
              <span className="pop-m">
                {recentDocs.length} <IconChevron dir="right" size={12} />
              </span>
            </button>
            {pendingDocs.length > 0 && (
              <button type="button" className="pop-row" onClick={() => setPath(["__pending"])}>
                <IconClock />
                <span className="font-semibold text-action">Menunggu keputusan Anda</span>
                <span className="pop-m">
                  {pendingDocs.length} <IconChevron dir="right" size={12} />
                </span>
              </button>
            )}
            {sharedDocs.length > 0 && (
              <button type="button" className="pop-row" onClick={() => setPath(["__shared"])}>
                <IconPeople />
                <span>Dari departemen lain</span>
                <span className="pop-m">
                  {sharedDocs.length} <IconChevron dir="right" size={12} />
                </span>
              </button>
            )}
            <div className="px-3 pb-0.5 pt-2 text-xs text-muted">Folder</div>
          </>
        )}

        {filteredFolders.map((f) => (
          <button
            key={f.id}
            type="button"
            className="pop-row"
            onClick={() => {
              setPath((p) => [...p, f.id]);
              setCreatingFolder(false);
            }}
          >
            <IconFolder />
            <span className="min-w-0 flex-1 truncate" title={f.name}>{f.name}</span>
            <span className="pop-m">
              {countInFolder(f.id)} <IconChevron dir="right" size={12} />
            </span>
          </button>
        ))}

        {filteredDocs.map((d) => {
          const isCurrent = d.id === currentSopId;
          return (
            <button
              key={d.id}
              type="button"
              className={cx("pop-row", isCurrent && "on")}
              title={[d.title || "SOP tanpa judul", d.number].filter(Boolean).join(" · ")}
              onClick={() => {
                onOpenSop(d.id);
                onClose();
              }}
            >
              <IconFile />
              {/* dua baris: judul selalu dapat lebar penuh, keterangan di bawahnya */}
              <span className="grid min-w-0 flex-1 text-left">
                <span className="truncate">{d.title || "SOP tanpa judul"}</span>
                <span className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
                  {isSharedToMe(d) && (
                    <span role="img" title={`Dibagikan ke Anda oleh ${d.ownerName}`} aria-label={`Dibagikan ke Anda oleh ${d.ownerName}`}>
                      <IconPeople />
                    </span>
                  )}
                  {d.ownerId !== accountId && <span>{d.ownerName}</span>}
                  {pendingDecisionBy(d)?.accountId === accountId ? (
                    <span className="font-semibold text-action">menunggu Anda</span>
                  ) : docStatusOf(d) !== "draft" ? (
                    <span>{DOC_STATUS_LABEL[docStatusOf(d)]}</span>
                  ) : null}
                  <span>{isCurrent ? "dibuka sekarang" : formatRelativeDate(d.updatedAt)}</span>
                </span>
              </span>
            </button>
          );
        })}

        {cur && filteredFolders.length === 0 && filteredDocs.length === 0 && !creatingFolder && (
          <div className="px-3 py-8 text-center text-xs text-muted">
            {cur === "__shared"
              ? "Belum ada SOP yang dibagikan dari departemen lain."
              : cur === "__pending"
                ? "Tidak ada SOP yang menunggu keputusan Anda."
              : "Folder kosong.\nBuat SOP atau subfolder di sini."}
          </div>
        )}
      </div>

      {/* Primary footer actions */}
      <div className="flex gap-1.5 pt-1.5">
        {canCreate && (
          <button
          type="button"
          className="btn btn-primary flex-1 text-xs"
          onClick={() => {
            onCreateSop(cur && !isCollection ? cur : null); /* null: folder unit milik akun */
            onClose();
          }}
        >
          <IconPlus /> SOP baru{cur && !isCollection ? " di sini" : ""}
        </button>
          )}
        {!isCollection && canCreateFolder && (
          <button
            type="button"
            className="btn text-xs"
            onClick={() => {
              setCreatingFolder((v) => !v);
              setFolderError("");
            }}
          >
            <IconFolder /> Folder baru
          </button>
        )}
      </div>

    </div>
  );
}
