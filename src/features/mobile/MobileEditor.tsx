"use client";

import { useState, type ReactNode } from "react";
import { IconDoc } from "../editor/icons";
import MobileCommentSheet from "./MobileCommentSheet";
import MobileTopBar, { type MenuItem } from "./MobileTopBar";
import type { Sop } from "@/domain/sop";
import type { Issue } from "@/domain/validate";
import { cx } from "@/lib/files";
import type { CommentEntry } from "@/store/workspace";
import type { WorkspaceTab } from "../editor/EditorSidebar";

const NAV: { id: WorkspaceTab; label: string; full: string; icon: ReactNode }[] = [
  { id: "identitas", label: "Identitas", full: "Identitas", icon: <path d="M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7" /> },
  { id: "dasar", label: "Dasar", full: "Dasar SOP", icon: <path d="M4 5c3-1 5-1 8 1 3-2 5-2 8-1v13c-3-1-5-1-8 1-3-2-5-2-8-1zM12 6v13" /> },
  { id: "prosedur", label: "Prosedur", full: "Prosedur", icon: <path d="M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1" /> },
  { id: "pengesahan", label: "Sahkan", full: "Pengesahan dan revisi", icon: <path d="M12 3l8 4v5c0 5-4 8-8 9-4-1-8-4-8-9V7zM8.5 12l2.5 2.5 4.5-5" /> },
  { id: "pratinjau", label: "Cetak", full: "Pratinjau dan cetak", icon: null },
];

interface Props {
  sop: Sop;
  draftLabel: string;
  saveStatus: string;
  tab: WorkspaceTab;
  onTab: (tab: WorkspaceTab) => void;
  badges: Record<WorkspaceTab, { n: number; error: boolean }>;
  issues: Issue[];
  comments: CommentEntry[];
  unread: number;
  onSeen: () => void;
  onAddComment: (target: string, text: string) => void;
  onReplyComment: (commentId: string, text: string) => void;
  /** null = panel komentar tertutup; selain itu sasaran komentar yang dipilih */
  commentTarget: string | null;
  onCommentTarget: (target: string | null) => void;
  menu: MenuItem[];
  messages: ReactNode;
  children: ReactNode;
}

/** Editor di HP: bilah atas, satu halaman kerja, dan navigasi lima bagian di bawah. */
export default function MobileEditor(p: Props) {
  const [typing, setTyping] = useState(false);

  /* saat mengetik, navigasi bawah disembunyikan supaya tidak menumpuk di atas keyboard */
  const isField = (el: EventTarget) => el instanceof HTMLElement && el.matches("input:not([type=checkbox]):not([type=radio]):not([type=file]), textarea");

  const saved = p.saveStatus === "menyimpan" ? "Menyimpan…" : p.saveStatus === "gagal" ? "Gagal menyimpan" : "Tersimpan";

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col bg-paper text-ink print:block print:min-h-0 print:max-w-none" onFocusCapture={(e) => setTyping(isField(e.target))} onBlurCapture={() => setTyping(false)}>
      <a href="#konten" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:border focus:border-action focus:bg-surface focus:px-3 focus:py-2">
        Lewati ke konten
      </a>
      <MobileTopBar
        title={p.sop.meta.title || "SOP tanpa judul"}
        subtitle={<><span>{p.draftLabel}</span> · <span role="status" data-save-status={p.saveStatus}>{saved}</span></>}
        comments={p.unread}
        onComments={() => p.onCommentTarget("")}
        menu={p.menu}
      />
      {p.messages}

      <main id="konten" tabIndex={-1} className="@container min-w-0 flex-1 px-4 py-4 outline-none print:p-0">
        {p.children}
      </main>

      {!typing && (
        <nav aria-label="Bagian SOP" className="no-print sticky bottom-0 z-20 grid grid-cols-5 bg-ink pb-[env(safe-area-inset-bottom,0px)] text-white">
          {NAV.map((n) => {
            const badge = p.badges[n.id];
            return (
              <button key={n.id} type="button" className={cx("relative grid min-h-14 justify-items-center content-center gap-0.5 text-[11px]", p.tab === n.id ? "bg-white/15 font-bold" : "text-white/75")}
                aria-current={p.tab === n.id ? "page" : undefined}
                aria-label={badge.n > 0 ? `${n.full}, ${badge.n} perlu diisi` : n.full}
                onClick={() => { p.onTab(n.id); window.scrollTo({ top: 0 }); }}>
                {n.icon ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>{n.icon}</svg> : <IconDoc />}
                {n.label}
                {badge.n > 0 && <span className="absolute right-2 top-1 min-w-4 rounded-full bg-danger px-1 text-[10px] font-bold">{badge.n}</span>}
              </button>
            );
          })}
        </nav>
      )}

      <MobileCommentSheet target={p.commentTarget} onClose={() => p.onCommentTarget(null)} comments={p.comments} stepCount={p.sop.steps.length} onAdd={p.onAddComment} onReply={p.onReplyComment} onSeen={p.onSeen} />
    </div>
  );
}
