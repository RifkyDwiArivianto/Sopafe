"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import Link from "next/link";
import { type Sop } from "@/domain/sop";
import { issueTab, type Issue } from "@/domain/validate";
import { cx } from "@/lib/files";
import { groupAudit, tidyAuditDetail, type AuditEntry } from "@/domain/audit";
import { initialsOf, type DocRecord, type UiPrefs } from "@/store/workspace";
import { BrandMark } from "../home/SiteHeader";
import {
  IconCheck,
  IconBook,
  IconClock,
  IconCollapseLeft,
  IconComment,
  IconDoc,
  IconEye,
  IconInfo,
  IconList,
  IconSteps,
} from "./icons";
import UserMenu from "./UserMenu";

export type SideTab = 0 | 1 | 2;
export type WorkspaceTab = "identitas" | "dasar" | "prosedur" | "pengesahan" | "pratinjau";
type StatusKind = "ok" | "wr" | "dt";

/** Satu menu = satu halaman kerja. Tidak ada submenu: setiap baris membuka halaman yang berbeda. */
interface StructItem {
  id: WorkspaceTab;
  label: string;
  /** keterangan singkat di bawah nama menu, mis. jumlah langkah */
  hint: string;
  status: StatusKind;
  /** halaman keluaran (pratinjau): tanpa centang atau hitungan masalah, hanya tujuan */
  output?: boolean;
  /** jumlah syarat wajib yang kurang di halaman ini (0 bila lengkap) */
  count: number;
  onClick: () => void;
}

export const WORKSPACE_TABS: { id: WorkspaceTab; label: string; Icon: () => React.JSX.Element }[] = [
  { id: "identitas", label: "Identitas", Icon: IconInfo },
  { id: "dasar", label: "Dasar SOP", Icon: IconBook },
  { id: "prosedur", label: "Prosedur", Icon: IconSteps },
  { id: "pengesahan", label: "Pengesahan dan revisi", Icon: IconClock },
  { id: "pratinjau", label: "Pratinjau dan cetak", Icon: IconDoc },
];

const SIDE_TABS: { id: SideTab; label: string; Icon: () => React.JSX.Element }[] = [
  { id: 0, label: "Struktur", Icon: IconList },
  { id: 1, label: "Audit", Icon: IconClock },
  { id: 2, label: "Komen", Icon: IconComment },
];

const STATUS_LABEL: Record<StatusKind, string> = {
  ok: "lengkap",
  wr: "perlu diisi",
  dt: "perlu diisi",
};


interface SidebarProps {
  /** komentar orang lain yang belum dibaca */
  unread: number;
  onSeen: () => void;
  sop: Sop;
  issues: Issue[];
  doc: DocRecord | null;
  prefs: UiPrefs;
  collapsed: boolean;
  onToggleCollapse: () => void;
  sideTab: SideTab;
  onSideTab: (tab: SideTab) => void;
  workspaceTab: WorkspaceTab;
  onWorkspaceTab: (tab: WorkspaceTab) => void;
  /** diisi bila akun ini hanya membaca: isi Struktur diganti pilihan tampilan */
  reading?: { view: "dokumen" | "flowchart"; onView: (view: "dokumen" | "flowchart") => void };
  tabIssues: Record<WorkspaceTab, { n: number; error: boolean }>;
  onWorkspaceTabKey: (e: ReactKeyboardEvent, index: number) => void;
  onOpenSettings: () => void;
  onOpenGuide: () => void;
  onLogout: () => void | Promise<void>;
  onJumpDoc: (railTab: "kelengkapan" | "tampilan") => void;
  onAddComment: (target: string, text: string) => void;
  onReplyComment: (commentId: string, text: string) => void;
  userInitials: string;
  userName: string;
  /** akun ini yang sedang ditunggu keputusannya */
  decisionForMe: boolean;
  userUnit: string;
  /** log audit dokumen ini (terlama di depan) */
  auditLog: AuditEntry[];
}

export default function EditorSidebar(props: SidebarProps) {
  const {
    sop,
    issues,
    doc,
    collapsed,
    onToggleCollapse,
    sideTab,
    onSideTab,
    workspaceTab,
    onWorkspaceTab,
    reading,
    tabIssues,
    onWorkspaceTabKey,
    onOpenSettings,
    onOpenGuide,
    onLogout,
    onJumpDoc,
    onAddComment,
    onReplyComment,
    userInitials,
    userName,
    userUnit,
    auditLog,
    unread,
    onSeen,
  } = props;

  const [composing, setComposing] = useState(false);
  const [commentTarget, setCommentTarget] = useState("Umum");
  const [commentText, setCommentText] = useState("");
  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

  const scrollRef = useRef<HTMLDivElement>(null);
  const [fadeTop, setFadeTop] = useState(false);
  const [fadeBot, setFadeBot] = useState(false);

  const updateScrollFade = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const allowTop = sideTab >= 2;
    setFadeTop(allowTop && el.scrollTop > 2);
    setFadeBot(el.scrollTop + el.clientHeight < el.scrollHeight - 2);
  }, [sideTab]);

  useEffect(() => {
    updateScrollFade();
  }, [updateScrollFade, sideTab, sop.steps.length, doc?.history.length, doc?.comments.length, doc?.activeDraftId, collapsed]);

  const flatItems: StructItem[] = useMemo(() => {
    /* Centang hanya bila halaman itu tidak punya syarat wajib yang kurang. Aturannya sama dengan gerbang pengajuan (issueTab). */
    const must = (tab: ReturnType<typeof issueTab>) => issues.filter((i) => i.severity === "error" && issueTab(i) === tab).length;
    const statusOf = (tab: ReturnType<typeof issueTab>): { status: StatusKind; count: number } => {
      const n = must(tab);
      return { status: n > 0 ? "wr" : "ok", count: n };
    };
    const plural = (n: number, word: string) => `${n} ${word}`;
    return [
      { id: "identitas", label: "Identitas", hint: "Kop, judul, nomor, tanggal", ...statusOf("identitas"), onClick: () => onWorkspaceTab("identitas") },
      { id: "dasar", label: "Dasar SOP", hint: "Tujuan, ruang lingkup, acuan", ...statusOf("dasar"), onClick: () => onWorkspaceTab("dasar") },
      {
        id: "prosedur",
        label: "Prosedur",
        hint: `${plural(sop.actors.length, "pelaksana")} · ${plural(sop.steps.length, "langkah")}`,
        ...statusOf("prosedur"),
        onClick: () => onWorkspaceTab("prosedur"),
      },
      { id: "pengesahan", label: "Pengesahan dan revisi", hint: "Pemeriksa, pengesah, versi", ...statusOf("pengesahan"), onClick: () => onWorkspaceTab("pengesahan") },
      {
        id: "pratinjau",
        label: "Pratinjau dan cetak",
        hint: "Lihat hasil dan cetak PDF",
        status: "ok",
        output: true,
        count: 0,
        onClick: () => onJumpDoc(issues.length > 0 ? "kelengkapan" : "tampilan"),
      },
    ];
  }, [sop, issues, onWorkspaceTab, onJumpDoc]);

  const warnCount = useMemo(() => flatItems.filter((x) => x.status === "wr").length, [flatItems]);
  const commentCount = unread;
  const commentsOpen = sideTab === 2 && !collapsed;
  useEffect(() => {
    if (commentsOpen) onSeen();
  }, [commentsOpen, onSeen]);

  const badgeCounts: [number, number, number] = [reading ? 0 : warnCount, 0, commentCount];

  const renderItem = (it: StructItem) => (
    <button
      key={it.id}
      type="button"
      className={cx("sb-r sb-nav", workspaceTab === it.id && "on")}
      aria-current={workspaceTab === it.id ? "page" : undefined}
      onClick={it.onClick}
    >
      <span className="sb-el">
        <span className="sb-nt">{it.label}</span>
        <span className="sb-nh">{it.hint}</span>
      </span>
      <span className="sb-cnt">
        {it.output ? (
          <span className="k-dt flex" aria-hidden="true">
            <IconEye />
          </span>
        ) : it.status === "ok" ? (
          <span className="k-ok flex" role="img" aria-label={STATUS_LABEL.ok}>
            <IconCheck />
          </span>
        ) : (
          <span className={it.status === "wr" ? "k-wr" : "k-dt"}>{it.count > 0 ? `${it.count} ${STATUS_LABEL[it.status]}` : STATUS_LABEL[it.status]}</span>
        )}
      </span>
    </button>
  );

  const submitComment = () => {
    const trimmed = commentText.trim();
    if (!trimmed) return;
    onAddComment(commentTarget, trimmed);
    setCommentText("");
    setComposing(false);
  };

  const submitReply = (commentId: string) => {
    const trimmed = replyText.trim();
    if (!trimmed) return;
    onReplyComment(commentId, trimmed);
    setReplyText("");
    setReplyOpenId(null);
  };

  return (
    <aside
      id="sidebar"
      aria-label="Navigasi dan panel SOP"
      data-collapsed={collapsed}
      className="side no-print"
    >

      {/* Bilah bawah pada layar HP (< 1024px) */}
      <div role="tablist" aria-label="Bagian editor" className="side-mobile">
        {WORKSPACE_TABS.map((t, i) => {
          const ti = tabIssues[t.id];
          return (
            <button
              key={t.id}
              role="tab"
              id={`tab-mob-${t.id}`}
              aria-label={t.label}
              aria-selected={workspaceTab === t.id}
              aria-controls={`panel-${t.id}`}
              tabIndex={workspaceTab === t.id ? 0 : -1}
              onClick={() => onWorkspaceTab(t.id)}
              onKeyDown={(e) => onWorkspaceTabKey(e, i)}
              className="mob-nav-btn"
            >
              <span className="relative inline-flex">
                <t.Icon />
                {ti.n > 0 && (
                  <span aria-hidden className={cx("badge nav-badge", ti.error && "badge-error")}>
                    {ti.n}
                  </span>
                )}
              </span>
              <span>{t.label}</span>
              {ti.n > 0 && <span className="sr-only">, {ti.n} masalah</span>}
            </button>
          );
        })}
      </div>

      {/* Sidebar desktop (>= 1024px) */}
      <div className="side-desktop">
        {collapsed ? (
          <>
            <Link href="/" aria-label="Sopafe, kembali ke beranda" title="Beranda">
              <BrandMark onDark />
            </Link>
            <div className="sb-rl">
              {SIDE_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={cx("sb-rb", sideTab === t.id && "on")}
                  onClick={() => {
                    onSideTab(t.id);
                    onToggleCollapse();
                  }}
                  title={t.label}
                  aria-label={`${t.label}${badgeCounts[t.id] ? ` (${badgeCounts[t.id]})` : ""}`}
                >
                  <t.Icon />
                  {badgeCounts[t.id] > 0 && <em className="sb-dot-em" aria-hidden="true" />}
                </button>
              ))}
            </div>
            <div className="flex-1" />
            <UserMenu
              variant="rail"
              initials={userInitials}
              name={userName}
              unit={userUnit}
              onOpenSettings={onOpenSettings}
              onOpenGuide={onOpenGuide}
              onLogout={onLogout}
            />
          </>
        ) : (
          <>
            <div className="sb-lr">
              <Link href="/" className="flex items-center gap-2.5 text-white no-underline" aria-label="Sopafe, kembali ke beranda">
                <BrandMark onDark />
                <span className="font-semibold tracking-tight">Sopafe</span>
              </Link>
              <button
                type="button"
                className="sb-ib ml-auto"
                onClick={onToggleCollapse}
                aria-expanded={true}
                aria-controls="sidebar"
                aria-label="Ciutkan sidebar"
                title="Ciutkan sidebar (Ctrl B)"
              >
                <IconCollapseLeft />
              </button>
            </div>

            <div className="sb-pn" role="tablist" aria-label="Panel sidebar">
              {SIDE_TABS.map((t) => {
                const active = sideTab === t.id;
                const badge = badgeCounts[t.id];
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={cx("sb-p", active && "on")}
                    onClick={() => onSideTab(t.id)}
                    title={badge > 0 && t.id === 0 ? `${t.label}: ${badge} halaman perlu diisi` : badge > 0 && t.id === 2 ? `${t.label}: ${badge} komentar baru` : t.label}
                    aria-label={`${t.label}${badge ? ` (${badge})` : ""}`}
                  >
                    <span>{t.label}</span>
                    {badge > 0 && !active && <em className="sb-dot-em" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>

            <div className="sb-pane">
              <div
                ref={scrollRef}
                onScroll={updateScrollFade}
                className={cx("sb-sc", fadeTop && "ft", fadeBot && "fb")}
                tabIndex={0}
                role="region"
                aria-label={`Daftar ${SIDE_TABS[sideTab].label}`}
              >
                {sideTab === 0 && reading && (
                  <>
                    <p className="sb-grp">Baca</p>
                    {([["dokumen", "Dokumen", "Seperti hasil cetak"], ["flowchart", "Flowchart", "Alur per pelaksana"]] as const).map(([v, label, hint]) => (
                      <button key={v} type="button" className={cx("sb-r sb-nav", reading.view === v && "on")} aria-current={reading.view === v ? "page" : undefined} onClick={() => reading.onView(v)}>
                        <span className="sb-el">
                          <span className="sb-nt">{label}</span>
                          <span className="sb-nh">{hint}</span>
                        </span>
                      </button>
                    ))}
                  </>
                )}

                {sideTab === 0 && !reading && (
                  <>
                    <p className="sb-grp">Isi dokumen</p>
                    {flatItems.slice(0, 3).map(renderItem)}
                    <p className="sb-grp sb-grp-sep">Tinjau dan terbitkan</p>
                    {flatItems.slice(3).map(renderItem)}
                  </>
                )}

                {sideTab === 1 && (
                  <div>
                    {auditLog.length === 0 ? (
                      <p className="px-2 py-4 text-xs" style={{ color: "var(--mu)" }}>
                        Belum ada aktivitas audit.
                      </p>
                    ) : (
                      groupAudit(auditLog).map(({ entry, count, firstAt }) => (
                        <div key={entry.id} className="sb-ev">
                          <span className="sb-av">{initialsOf(entry.actor)}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block line-clamp-3 break-words text-white/95" title={entry.detail}>
                              {tidyAuditDetail(entry.detail)}
                              {count > 1 ? ` (${count}×)` : ""}
                            </span>
                            <span className="text-xs" style={{ color: "var(--mu)" }}>
                              {entry.actor} · {count > 1 ? `${new Date(firstAt).toLocaleString("id-ID")} sampai ${new Date(entry.at).toLocaleTimeString("id-ID")}` : new Date(entry.at).toLocaleString("id-ID")}
                            </span>
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {sideTab === 2 && (
                  <div>
                    {(doc?.comments ?? []).length === 0 ? (
                      <p className="px-2 py-4 text-xs" style={{ color: "var(--mu)" }}>
                        Belum ada komentar. Tambahkan catatan untuk kolaborator atau peninjau di bawah.
                      </p>
                    ) : (
                      (doc?.comments ?? []).map((c) => (
                        <div key={c.id} className="sb-th">
                          <span className="sb-av">{c.initials}</span>
                          <div className="min-w-0 flex-1">
                            <span className="block text-xs" style={{ color: "var(--mu)" }}>
                              pada {c.target} · {c.date}
                            </span>
                            <span className="my-0.5 block text-white">{c.text}</span>
                            {c.replies.map((r) => (
                              <div key={r.id} className="mt-1.5 border-l-2 border-white/20 pl-2 text-xs">
                                <span className="font-semibold text-white">{r.author}</span>{" "}
                                <span style={{ color: "var(--mu)" }}>· {r.time}</span>
                                <p className="text-white/90">{r.text}</p>
                              </div>
                            ))}
                            {replyOpenId === c.id ? (
                              <div className="mt-1.5 flex gap-1">
                                <input
                                  aria-label="Balas komentar"
                                  className="h-7 min-w-0 flex-1 rounded bg-white px-2 text-xs text-[#16213e]"
                                  placeholder="Tulis balasan…"
                                  value={replyText}
                                  onChange={(e) => setReplyText(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      submitReply(c.id);
                                    }
                                    if (e.key === "Escape") setReplyOpenId(null);
                                  }}
                                />
                                <button
                                  type="button"
                                  className="h-7 rounded px-2 text-xs font-semibold text-white"
                                  style={{ background: "var(--acc)" }}
                                  onClick={() => submitReply(c.id)}
                                >
                                  Kirim
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                className="mt-0.5 border-0 bg-transparent p-0 text-xs underline"
                                style={{ color: "var(--mu)" }}
                                onClick={() => {
                                  setReplyOpenId(c.id);
                                  setReplyText("");
                                }}
                              >
                                {c.replies.length > 0 ? `${c.replies.length} balasan · Balas` : "Balas"}
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>

              {sideTab === 2 && (
                <div className="sb-pin">
                  {composing ? (
                    <div className="grid gap-1.5 rounded-lg p-2" style={{ background: "var(--sb2)" }}>
                      <select
                        aria-label="Bagian yang dikomentari"
                        className="h-7 rounded bg-white px-2 text-xs text-[#16213e]"
                        value={commentTarget}
                        onChange={(e) => setCommentTarget(e.target.value)}
                      >
                        <option value="Umum">Umum</option>
                        <option value="Informasi SOP">Informasi SOP</option>
                        <option value="Dokumen">Dokumen</option>
                        {sop.steps.map((s, idx) => (
                          <option key={s.id} value={`Langkah ${idx + 1}`}>
                            Langkah {idx + 1}
                          </option>
                        ))}
                      </select>
                      <textarea
                        aria-label="Isi komentar"
                        rows={2}
                        className="rounded bg-white p-2 text-xs text-[#16213e]"
                        placeholder="Tulis komentar…"
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                            e.preventDefault();
                            submitComment();
                          }
                          if (e.key === "Escape") setComposing(false);
                        }}
                      />
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          className="h-7 rounded px-2.5 text-xs text-white/80 hover:bg-white/10"
                          onClick={() => setComposing(false)}
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          className="h-7 rounded px-3 text-xs font-semibold text-white"
                          style={{ background: "var(--acc)" }}
                          onClick={submitComment}
                        >
                          Kirim
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="sb-r"
                      style={{ background: "var(--sb2)", color: "var(--mu)" }}
                      onClick={() => setComposing(true)}
                    >
                      Tulis komentar…
                    </button>
                  )}
                </div>
              )}

            </div>

            <UserMenu
              variant="full"
              initials={userInitials}
              name={userName}
              unit={userUnit}
              onOpenSettings={onOpenSettings}
              onOpenGuide={onOpenGuide}
              onLogout={onLogout}
            />
          </>
        )}
      </div>
    </aside>
  );
}
