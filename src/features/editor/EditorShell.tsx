"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSopStore } from "@/store/sopStore";
import { accountUnitName, canCreateSop, needsReviewer } from "@/domain/accounts";
import { initialsOf, type DocRecord } from "@/store/workspace";
import { awaitingDecision, canShare, filesRootLabel, isReadOnly, myRoleOf, pendingDecisionBy, workspaceForAccount } from "@/store/access";
import { DOC_STATUS_LABEL, type SopMeta } from "@/domain/sop";
import * as ops from "@/domain/ops";
import { issueTab, validate, type Issue, type IssueTab } from "@/domain/validate";
import { docInfo } from "@/domain/docView";
import { cx } from "@/lib/files";
import { useSession } from "@/store/useSession";
import StepsPanel from "../steps/StepsPanel";
import FlowchartPanel from "../flowchart/FlowchartPanel";
import MetaForm from "../meta/MetaForm";
import BasisForm from "../meta/BasisForm";
import ApprovalForm from "../meta/ApprovalForm";
import DocumentPreview from "../preview/DocumentPreview";
import DocumentRail, { type RailTab } from "../preview/DocumentRail";
import Panduan from "./Panduan";
import EditorSidebar, { WORKSPACE_TABS, type SideTab, type WorkspaceTab } from "./EditorSidebar";
import EditorPopovers, { type ActiveOverlay } from "./EditorPopovers";
import { IconChevron, IconClose, IconFolder, IconLock, IconMore, IconSliders } from "./icons";
import { useEditorDoc } from "./useEditorDoc";
import { ToastHost } from "./toast";
import { useDocHandlers, type Notice } from "./useDocHandlers";
import MobileReader, { type ReaderTab } from "../mobile/MobileReader";
import ApprovalCard from "../reader/ApprovalCard";
import DecisionHistory from "../meta/DecisionHistory";
import RevisionDialog from "../meta/RevisionDialog";
import MobileEditor from "../mobile/MobileEditor";
import MobileSteps from "../mobile/MobileSteps";
import ValidationPanel from "../preview/ValidationPanel";
import LineOptions from "../preview/LineOptions";
import LoadingScreen from "@/features/brand/LoadingScreen";
import ErrorScreen from "@/features/brand/ErrorScreen";

const scrollBehavior = (): ScrollBehavior =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

/* Saat mencetak, lebar yang diukur adalah lebar kertas (A4 potret ±794px), bukan lebar layar. Tata letak tidak boleh ikut berganti. */
const isPrinting = () => window.matchMedia("print").matches;

export default function EditorShell({ id }: { id: string }) {
  const router = useRouter();
  const { ready: sessionReady, error: sessionError, retry: retrySession, account, logout, refreshAccounts, updateProfile, markSignature } = useSession();
  const sop = useSopStore((s) => s.sop);
  const apply = useSopStore((s) => s.apply);
  const saveStatus = useSopStore((s) => s.status);

  const [tab, setTab] = useState<WorkspaceTab>("identitas");
  const [sideTab, setSideTab] = useState<SideTab>(0);
  const [view, setView] = useState<"tabel" | "diagram">("tabel");
  const [splitView, setSplitView] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [confirmPrint, setConfirmPrint] = useState(false);
  const [railTab, setRailTab] = useState<RailTab>("kelengkapan");
  const [showGuide, setShowGuide] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [userChoseSidebar, setUserChoseSidebar] = useState(false);
  const [narrow1600, setNarrow1600] = useState(false);
  const [overlay, setOverlay] = useState<ActiveOverlay>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  /* versi yang sedang dilihat (hanya baca) di tab Pratinjau */
  const [viewId, setViewId] = useState<string | null>(null);
  const [isPhone, setIsPhone] = useState(false);
  /* HP: null = panel komentar tertutup */
  const [commentTarget, setCommentTarget] = useState<string | null>(null);
  const [revising, setRevising] = useState(false);
  const [readView, setReadView] = useState<"dokumen" | "flowchart">("dokumen");
  const [readerTab, setReaderTab] = useState<ReaderTab>("langkah");
  const [activeField, setActiveField] = useState<string | null>(null);

  const { workspace, workspaceRef, commit, replaceSop, runApproval, prefs, updatePrefs, loadError, retryable, reload, saveError } = useEditorDoc(id, account, sessionReady && !sessionError);
  const fileRef = useRef<HTMLInputElement>(null);
  const filesBtnRef = useRef<HTMLButtonElement>(null);

  const docRecord: DocRecord | null = workspace.docs[id] ?? null;
  const viewed = docRecord?.versions.find((v) => v.id === viewId);
  const viewedSopRef = useRef(viewed?.sop);
  viewedSopRef.current = viewed?.sop;
  const canRevise = !!docRecord && docRecord.ownerId === account?.id;
  const readOnly = isReadOnly({ account, doc: docRecord, sop, mobile: false });
  const readOnlyRef = useRef(readOnly);
  readOnlyRef.current = readOnly;
  const canEditCurrentDoc = useCallback(() => !readOnlyRef.current, []);
  const myRole = docRecord && account ? myRoleOf(docRecord, account.id) : null;
  const userInitials = initialsOf(account?.name ?? "");
  /* pesan gagal simpan ikut hilang begitu simpan berhasil lagi (mis. setelah dicoba ulang otomatis) */
  const saveNoticeRef = useRef<string | null>(null);
  useEffect(() => {
    if (saveError) {
      saveNoticeRef.current = saveError;
      setNotice({ kind: "error", text: saveError });
      return;
    }
    const shown = saveNoticeRef.current;
    saveNoticeRef.current = null;
    if (shown) setNotice((cur) => (cur && cur.kind === "error" && cur.text === shown ? null : cur));
  }, [saveError]);

  const handlers = useDocHandlers({
    id,
    account,
    workspaceRef,
    commit,
    replaceSop,
    runApproval,
    setNotice,
    closeOverlay: () => setOverlay(null),
    openSop: (targetId) => router.push(`/editor/${encodeURIComponent(targetId)}`),
    onVersionCreated: () => setTab("identitas"),
    onVersionLocked: () => setSideTab(1),
  });

  const issues = useMemo(() => (sop ? validate(sop) : []), [sop]);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 1023.98px)");
    const update = () => {
      if (!isPrinting()) setIsPhone(media.matches);
    };
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  /* dokumen selalu tampil di samping form bila layar cukup lebar (≥1280px); di bawah itu lewat tab Pratinjau */
  useEffect(() => {
    const media = window.matchMedia("(min-width: 1280px)");
    const update = () => {
      if (!isPrinting()) setSplitView(media.matches);
    };
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const tabIssueList = useMemo(() => {
    const by = (tab: IssueTab) => issues.filter((i) => issueTab(i) === tab);
    return {
      identitas: by("identitas"),
      dasar: by("dasar"),
      prosedur: by("prosedur"),
      pengesahan: by("pengesahan"),
      pratinjau: [] as Issue[],
    } as Record<WorkspaceTab, Issue[]>;
  }, [issues]);

  const tabIssues = useMemo(() => {
    const out = {} as Record<WorkspaceTab, { n: number; error: boolean }>;
    (Object.keys(tabIssueList) as WorkspaceTab[]).forEach((k) => {
      const n = tabIssueList[k].filter((i) => i.severity === "error").length;
      out[k] = { n, error: n > 0 };
    });
    return out;
  }, [tabIssueList]);

  /* panduan singkat: otomatis tampil sekali pada pembukaan pertama */
  useEffect(() => {
    try {
      /* panduan menjelaskan tata letak layar lebar: di HP hanya dibuka lewat menu */
      if (window.matchMedia("(max-width: 1023.98px)").matches) return;
      if (!window.localStorage.getItem("guideSeen")) {
        setShowGuide(true);
        window.localStorage.setItem("guideSeen", "1");
      }
    } catch {
      /* abaikan bila penyimpanan browser dinonaktifkan */
    }
  }, []);

  /* sidebar: ingat pilihan ciut/terbentang; bila belum pernah memilih, ciut di layar menengah */
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("sidebarCollapsed");
      setUserChoseSidebar(saved !== null);
      setCollapsed(saved !== null ? saved === "1" : window.innerWidth < 1280);
    } catch {
      setCollapsed(window.innerWidth < 1280);
    }
  }, []);

  /* aturan lebar: di Prosedur, layar < 1600px memakai rail sempit (kecuali pengguna sudah memilih sendiri) */
  useEffect(() => {
    const media = window.matchMedia("(max-width: 1599px)");
    const update = () => {
      if (!isPrinting()) setNarrow1600(media.matches);
    };
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const sidebarCollapsed = userChoseSidebar ? collapsed : collapsed || (tab === "prosedur" && narrow1600);

  const toggleSidebar = useCallback(() => {
    setOverlay(null);
    const next = !sidebarCollapsed;
    setUserChoseSidebar(true);
    setCollapsed(next);
    try {
      window.localStorage.setItem("sidebarCollapsed", next ? "1" : "0");
    } catch {
      /* abaikan bila penyimpanan browser dinonaktifkan */
    }
  }, [sidebarCollapsed]);

  const doPrint = useCallback(() => {
    setConfirmPrint(false);
    handlers.logPrint(viewedSopRef.current);
    window.setTimeout(() => window.print(), 500);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account, id]);

  const printNow = useCallback(() => {
    setOverlay(null);
    setTab("pratinjau");
    setReadView("dokumen");
    /* pembaca tidak bisa melengkapi isian, jadi langsung cetak */
    if (!viewId && !readOnlyRef.current && issues.length > 0) {
      setRailTab("kelengkapan");
      setConfirmPrint(true);
    } else {
      doPrint();
    }
  }, [viewId, issues.length, doPrint]);

  const goToIssue = useCallback((issue: Issue) => {
    if (issue.stepId) {
      const stepId = issue.stepId;
      setTab("prosedur");
      setView("tabel");
      setSelectedId(stepId);
      window.setTimeout(() => {
        document.getElementById(`step-${stepId}`)?.scrollIntoView({ block: "center", behavior: scrollBehavior() });
        document.getElementById(`text-${stepId}`)?.focus({ preventScroll: true });
      }, 60);
    } else if (issue.field) {
      const field = issue.field;
      const basisField = issue.section === "dasar" || ["purpose", "scope", "legalBasis", "relations", "qualifications", "equipment", "warning", "recording"].includes(field);
      setTab(basisField ? "dasar" : "identitas");
      window.setTimeout(() => {
        const input = document.getElementById(`meta-${field}`);
        const folded = input?.closest("details"); // di HP sebagian isian ada di bagian lipat
        if (folded) folded.open = true;
        input?.focus();
      }, 60);
    } else if (issue.section) {
      setTab(issue.section);
    }
  }, []);

  const goToField = useCallback(
    (field: keyof SopMeta) => goToIssue({ code: "meta-missing", severity: "warning", message: "", field }),
    [goToIssue],
  );

  const jumpDoc = useCallback((rt: RailTab) => {
    setTab("pratinjau");
    setRailTab(rt);
  }, []);

  /* bidang formulir yang difokus: kertas di samping mengikutinya */
  useEffect(() => {
    const onFocusIn = (e: FocusEvent) => {
      const id = (e.target as HTMLElement | null)?.id;
      if (id?.startsWith("meta-")) setActiveField(id.slice(5));
    };
    document.addEventListener("focusin", onFocusIn);
    return () => document.removeEventListener("focusin", onFocusIn);
  }, []);

  /* pintasan keyboard global: Ctrl+B (sidebar), Esc (tutup popup), Ctrl+Z/Y (undo/redo), Ctrl+P (cetak) */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && overlay) {
        e.preventDefault();
        setOverlay(null);
        return;
      }
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k === "b") {
        e.preventDefault();
        toggleSidebar();
        return;
      }
      if (k === "p") {
        e.preventDefault();
        printNow();
        return;
      }
      if ((e.target as HTMLElement).closest("input, textarea, select, [contenteditable='true']")) return;
      const t = useSopStore.temporal.getState();
      if (!canEditCurrentDoc()) return;
      if (k === "z" && !e.shiftKey) {
        e.preventDefault();
        t.undo();
      } else if ((k === "z" && e.shiftKey) || k === "y") {
        e.preventDefault();
        t.redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canEditCurrentDoc, overlay, printNow, toggleSidebar]);

  const selectFromChart = (stepId: string) => {
    setSelectedId(stepId);
    setView("tabel");
    requestAnimationFrame(() =>
      document.getElementById(`step-${stepId}`)?.scrollIntoView({ block: "nearest", behavior: scrollBehavior() }),
    );
  };

  const routeLine = (from: string, index: number, patch: Parameters<typeof ops.setRoute>[3]) => apply((cur) => ops.setRoute(cur, from, index, patch));

  const importFile = async (file: File) => {
    await handlers.importFile(file);
  };

  const onTabKey = (e: ReactKeyboardEvent, index: number) => {
    const last = WORKSPACE_TABS.length - 1;
    const fwd = e.key === "ArrowRight" || e.key === "ArrowDown";
    const back = e.key === "ArrowLeft" || e.key === "ArrowUp";
    const next = fwd
      ? (index + 1) % WORKSPACE_TABS.length
      : back
        ? (index + last) % WORKSPACE_TABS.length
        : e.key === "Home"
          ? 0
          : e.key === "End"
            ? last
            : -1;
    if (next < 0) return;
    e.preventDefault();
    const nextId = WORKSPACE_TABS[next].id;
    setTab(nextId);
    const desktopEl = document.getElementById(`tab-${nextId}`);
    const mobEl = document.getElementById(`tab-mob-${nextId}`);
    if (desktopEl && desktopEl.offsetParent !== null) desktopEl.focus();
    else mobEl?.focus();
  };

  const ownerAccountId = sop?.approval.owner?.accountId;
  const reviewerId = sop?.approval.reviewer?.accountId;
  const approverId = sop?.approval.approver?.accountId;
  const canSubmitApproval =
    !!sop && !!account && !readOnly && account.id === ownerAccountId &&
    issues.every((issue) => issue.severity !== "error") &&
    !!approverId && approverId !== ownerAccountId &&
    (!needsReviewer(ownerAccountId) || (!!reviewerId && new Set([ownerAccountId, reviewerId, approverId]).size === 3)) &&
    (sop.meta.version === "1.0" || !!sop.approval.changeDescription?.trim());

  const pickFile = () => {
    setOverlay(null);
    fileRef.current?.click();
  };
  const openGuide = () => {
    setOverlay(null);
    setShowGuide(true);
  };
  const signOut = async () => {
    await logout();
    router.replace("/masuk");
  };
  const waitingForMe = useMemo(() => (account ? awaitingDecision(workspace, account.id) : []), [account, workspace]);
  const pending = docRecord ? pendingDecisionBy({ ...docRecord, drafts: docRecord.drafts.map((d) => (d.id === docRecord.activeDraftId && sop ? { ...d, sop } : d)) }) : null;
  const isDecider = !!pending && pending.accountId === account?.id;
  /* yang tidak boleh menyunting mendapat mode baca, bukan formulir yang dikunci */
  const reading = readOnly && !!docRecord && !!account;
  const showingDoc = reading || tab === "pratinjau";
  const showSplit = splitView && !showingDoc;
  const flowBeside = splitView && tab === "prosedur";
  const visibleWorkspace = useMemo(() => (account ? workspaceForAccount(workspace, account) : workspace), [account, workspace]);

  if (sessionError && !account) return <ErrorScreen message={sessionError} onRetry={retrySession} />;
  if (loadError && retryable) return <ErrorScreen message={loadError} onRetry={reload} />;
  if (loadError) {
    return (
      <main className="mx-auto max-w-xl p-8">
        <h1 className="text-2xl font-semibold">SOP ini tidak bisa dibuka</h1>
        <p role="alert" className="mt-3 text-danger">
          {loadError}
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link href="/" className="btn">
            Buka SOP milik akun ini
          </Link>
          <Link href="/masuk" className="btn">
            Ganti akun
          </Link>
        </div>
      </main>
    );
  }
  if (!sop) {
    return <LoadingScreen label="Memuat SOP…" onRetry={account ? reload : retrySession} />;
  }

  const activeDraftName = docRecord?.drafts.find((d) => d.id === docRecord.activeDraftId)?.name ?? `Draf ${sop.meta.version || "1.0"}`;
  const currentChipLabel = sop.status === "draft" ? activeDraftName : `Versi ${sop.meta.version || "1.0"}`;
  /* saat melihat versi lama, tombol di bilah atas menyebut versi yang sedang tampil */
  const draftChipLabel = viewed ? `Melihat · v${viewed.version}` : currentChipLabel;
  const popovers = (
    <EditorPopovers
        overlay={overlay}
        onClose={() => setOverlay(null)}
        collapsed={sidebarCollapsed}
        filesAnchorRef={filesBtnRef}
        workspace={visibleWorkspace}
        currentSopId={id}
        currentSopTitle={sop.meta.title}
        accountName={account?.name ?? ""}
        accountEmail={account?.email ?? ""}
        accountTitle={account?.title ?? ""}
        accountId={account?.id ?? ""}
        accountUnit={account ? accountUnitName(account) : ""}
        isAdmin={account?.isAdmin === true}
        canCreate={!!account && canCreateSop(account)}
        canCreateFolder
        readOnly={readOnly}
        doc={docRecord}
        prefs={prefs}
        onUpdatePrefs={updatePrefs}
        onOpenSop={(targetId) => router.push(`/editor/${encodeURIComponent(targetId)}`)}
        onCreateSop={handlers.createSop}
        onCreateFolder={handlers.createFolder}
        onExportJson={handlers.exportJson}
        onImportJson={isPhone ? undefined : pickFile}
        onOpenGuide={openGuide}
        onLogout={signOut}
        onAccountsChanged={async () => {
          await refreshAccounts();
        }}
        onUpdateProfile={updateProfile}
        hasSignature={!!account?.hasSignature}
        onSignatureChanged={markSignature}
        onSelectDraft={handlers.selectDraft}
        onCreateDraft={handlers.createDraft}
        onRenameDraft={handlers.renameDraft}
        onDuplicateDraft={handlers.duplicateDraft}
        onDeleteDraft={handlers.deleteDraft}
        onRestoreVersion={handlers.restoreVersion}
        canRevise={canRevise}
        viewId={viewed?.id ?? null}
        onBack={() => { setViewId(null); setOverlay(null); }}
        onView={(versionId: string) => {
          /* Tanpa draf revisi, versi Berlaku adalah dokumen itu sendiri: kembali ke dokumen, bukan salinan hanya-baca. */
          const isCurrent = sop.status === "published" && docRecord?.versions.find((v) => v.id === versionId)?.sop.status === "published";
          setViewId(isCurrent ? null : versionId);
          setTab("pratinjau");
          setOverlay(null);
        }}
        onCancelRevision={handlers.cancelRevision}
        canRevoke={account?.role === "kepala-divisi" && !account.isAdmin}
        onRevoke={handlers.revoke}
        onOpenLockDialog={() => setOverlay("lockVersion")}
        onLockVersion={handlers.lockVersion}
        onAddShare={handlers.addShare}
        onChangeShareRole={handlers.changeShareRole}
        onRemoveShare={handlers.removeShare}
      />
  );

  /* HP: draf yang boleh disunting dibuka di editor; selain itu (dan saat melihat versi lama) di mode baca */
  if (isPhone && !readOnly && !viewed) {
    const list = docRecord?.comments ?? [];
    const rejection = sop.approval.rejection;
    const temporal = useSopStore.temporal;
    return (
      <div className="app-root min-h-screen">
        <MobileEditor
          sop={sop}
          draftLabel={draftChipLabel}
          saveStatus={saveStatus}
          tab={tab}
          onTab={(t) => { setConfirmPrint(false); setTab(t); }}
          badges={tabIssues}
          issues={issues}
          comments={list}
          onAddComment={handlers.addComment}
          onReplyComment={handlers.replyComment}
          commentTarget={commentTarget}
          onCommentTarget={setCommentTarget}
          menu={[
            { label: `Versi: ${draftChipLabel}`, onClick: () => setOverlay("drafts") },
            ...(canShare(docRecord, account) ? [{ label: "Bagikan", onClick: () => setOverlay("share") }] : []),
            { label: "Urungkan", onClick: () => temporal.getState().undo() },
            { label: "Ulangi", onClick: () => temporal.getState().redo() },
            { label: "Panduan", onClick: openGuide },
            { label: "Pengaturan", onClick: () => setOverlay("settings") },
          ]}
          messages={
            <>
              {notice && (
                <div role={notice.kind === "error" ? "alert" : "status"} className={cx("no-print flex items-start justify-between gap-3 px-4 py-2 text-sm", notice.kind === "error" ? "bg-danger-soft text-danger" : "bg-action-soft")}>
                  <p>{notice.text}</p>
                  <button type="button" className="btn btn-icon shrink-0" aria-label="Tutup pesan" onClick={() => setNotice(null)}><IconClose /></button>
                </div>
              )}
              {rejection && <p className="no-print bg-danger-soft px-4 py-2 text-sm text-danger">Ditolak {rejection.name}: {rejection.reason}</p>}
            </>
          }
        >
          {tab === "identitas" && <MetaForm compact sop={sop} ownerName={docRecord?.ownerName ?? account?.name ?? ""} readOnly={false} />}
          {tab === "dasar" && <BasisForm compact sop={sop} readOnly={false} />}
          {tab === "prosedur" && (
            <>
              <div className="mb-3 flex gap-1" role="group" aria-label="Tampilan">
                <button type="button" className={cx("btn min-h-11 flex-1", view === "tabel" && "btn-primary")} aria-pressed={view === "tabel"} onClick={() => setView("tabel")}>Langkah</button>
                <button type="button" className={cx("btn min-h-11 flex-1", view === "diagram" && "btn-primary")} aria-pressed={view === "diagram"} onClick={() => setView("diagram")}>Flowchart</button>
              </div>
              {view === "tabel" ? (
                <MobileSteps sop={sop} selectedId={selectedId} onSelect={setSelectedId} comments={list} onOpenComments={setCommentTarget} />
              ) : (
                <FlowchartPanel sop={sop} selectedId={selectedId} onSelect={selectFromChart} onRoute={routeLine} />
              )}
            </>
          )}
          {tab === "pengesahan" && (
            <ApprovalForm
              sop={sop}
              account={account}
              readOnly={false}
              canSubmit={canSubmitApproval}
              onSubmit={handlers.submit}
              onDecision={handlers.decide}
              onWithdraw={handlers.withdraw}
              onCreateVersion={handlers.createVersion}
              canRevise={canRevise}
              issues={issues}
              onGo={goToIssue}
              onOpenSettings={() => setOverlay("settings")}
              audit={workspace.audit.filter((e) => e.docId === sop.id)}
            />
          )}
          {tab === "pratinjau" && (
            <>
              <button type="button" className="btn btn-primary no-print mb-3 min-h-11 w-full" onClick={printNow}>Cetak / Simpan PDF</button>
              <ValidationPanel issues={issues} onGo={goToIssue} confirming={confirmPrint} onPrintAnyway={doPrint} onDismiss={() => setConfirmPrint(false)} />
              <LineOptions show={docInfo(sop).view.show} onChange={(show) => apply((cur) => ops.updateView(cur, { show }))} />
              <DocumentPreview sop={sop} onFix={goToField} ownerName={docRecord?.ownerName ?? account?.name ?? ""} printedBy={account?.name ?? ""} />
            </>
          )}
        </MobileEditor>
        <ToastHost />
        {showGuide && <Panduan onClose={() => setShowGuide(false)} />}
        {popovers}
      </div>
    );
  }

  if (isPhone) {
    const revoked = docRecord?.versions.find((v) => v.label === "Dicabut")?.note;
    const rejection = sop.status === "draft" ? sop.approval.rejection : undefined;
    const shown = viewed?.sop ?? sop;
    return (
      <div className="app-root min-h-screen">
        <MobileReader
          sop={shown}
          comments={docRecord?.comments ?? []}
          onAddComment={handlers.addComment}
          onReplyComment={handlers.replyComment}
          decide={!viewed && isDecider && pending ? pending.stage : null}
          canWithdraw={!viewed && (sop.status === "review" || sop.status === "approved") && account?.id === ownerAccountId}
          hasSignature={!!account?.hasSignature}
          tab={readerTab}
          onTab={setReaderTab}
          onDecide={handlers.decide}
          onWithdraw={handlers.withdraw}
          onPrint={() => {
            setReaderTab("dokumen");
            doPrint();
          }}
          onOpenSettings={() => setOverlay("settings")}
          document={<DocumentPreview sop={shown} onFix={() => undefined} ownerName={docRecord?.ownerName ?? account?.name ?? ""} printedBy={account?.name ?? ""} />}
          info={
            viewed ? (
              <p className="flex flex-wrap items-center gap-2 text-sm">
                Versi v{viewed.version} (hanya baca).
                <button type="button" className="btn min-h-11 text-sm" onClick={() => setViewId(null)}>Kembali ke dokumen</button>
              </p>
            ) : (
              <>
                {pending && !isDecider && <p className="text-sm">Menunggu {pending.name}.</p>}
                {isDecider && <p className="text-sm">Diajukan oleh {sop.approval.owner?.name}.</p>}
                {sop.status === "obsolete" && revoked && <p className="text-sm">Alasan pencabutan: {revoked}</p>}
                {rejection && <p className="text-sm text-danger">Ditolak {rejection.name}: {rejection.reason}</p>}
                {sop.status === "draft" && <p className="text-sm text-muted">Anda hanya punya akses lihat untuk SOP ini.</p>}
                <details className="text-sm">
                  <summary className="flex min-h-11 cursor-pointer items-center font-semibold">Riwayat keputusan</summary>
                  <DecisionHistory audit={workspace.audit.filter((e) => e.docId === id)} />
                </details>
              </>
            )
          }
          messages={
            notice && (
              <div role={notice.kind === "error" ? "alert" : "status"} className={cx("flex items-start justify-between gap-3 px-4 py-2 text-sm", notice.kind === "error" ? "bg-danger-soft text-danger" : "bg-action-soft")}>
                <p>{notice.text}</p>
                <button type="button" className="btn btn-icon shrink-0" aria-label="Tutup pesan" onClick={() => setNotice(null)}>
                  <IconClose />
                </button>
              </div>
            )
          }
          versionLabel={draftChipLabel}
          menu={[
            { label: `Versi: ${draftChipLabel}`, onClick: () => setOverlay("drafts") },
            ...(canShare(docRecord, account) ? [{ label: "Bagikan", onClick: () => setOverlay("share") }] : []),
            ...(canRevise && !viewed && sop.status === "published" ? [{ label: "Mulai revisi", onClick: () => setRevising(true) }] : []),
            { label: "Pengaturan", onClick: () => setOverlay("settings") },
          ]}
        />
        {revising && sop.status === "published" && <RevisionDialog version={sop.meta.version} onClose={() => setRevising(false)} onCreate={handlers.createVersion} />}
        <ToastHost />
        {showGuide && <Panduan onClose={() => setShowGuide(false)} />}
        {popovers}
      </div>
    );
  }

  return (
    <div className="app-root min-h-screen lg:flex" data-sidebar-theme={prefs.theme}>
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:border focus:border-action focus:bg-surface focus:px-3 focus:py-2"
      >
        Lewati ke konten
      </a>

      <EditorSidebar
        sop={sop}
        issues={issues}
        doc={docRecord}
        prefs={prefs}
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleSidebar}
        sideTab={sideTab}
        onSideTab={setSideTab}
        workspaceTab={tab}
        reading={reading ? { view: readView, onView: (v) => { setReadView(v); setViewId(null); } } : undefined}
        onWorkspaceTab={setTab}
        tabIssues={tabIssues}
        onWorkspaceTabKey={onTabKey}
        onOpenSettings={() => setOverlay("settings")}
        onOpenGuide={openGuide}
        onLogout={signOut}
        onJumpDoc={jumpDoc}
        onAddComment={handlers.addComment}
        onReplyComment={handlers.replyComment}
        userInitials={userInitials}
        decisionForMe={isDecider}
        userName={account?.name ?? ""}
        userUnit={account?.title ?? ""} 
        auditLog={workspace.audit.filter((e) => e.docId === id)}
      />

      <div className="min-w-0 flex-1 pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] lg:pb-0 print:pb-0">
        <header className="top-bar no-print sm:sticky sm:top-0 sm:z-30">
          <div className="mx-auto flex max-w-[1500px] flex-wrap items-center gap-x-2.5 gap-y-2 sm:flex-nowrap px-4 py-2 max-sm:flex-nowrap sm:px-6">
            <Link href="/" className="hidden font-sans text-lg font-semibold text-ink sm:inline lg:hidden">
              Sopafe
            </Link>

            <button
              ref={filesBtnRef}
              type="button"
              className="btn relative min-h-9 max-sm:order-1 border-0 bg-action-soft px-2.5 text-sm text-ink hover:bg-head"
              onClick={() => setOverlay((o) => (o === "files" ? null : "files"))}
              aria-expanded={overlay === "files"}
            >
              <IconFolder />
              <span className="max-sm:sr-only">{filesRootLabel(workspace, account)}</span>
              {waitingForMe.length > 0 && (
                <span
                  className="absolute -right-1.5 -top-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-action px-1 text-[10px] font-bold text-white ring-2 ring-surface"
                  title={`${waitingForMe.length} SOP menunggu keputusan Anda`}
                  aria-label={`${waitingForMe.length} SOP menunggu keputusan Anda`}
                >
                  {waitingForMe.length}
                </span>
              )}
              <span className="max-sm:hidden"><IconChevron dir="down" size={12} /></span>
            </button>

            <div className="min-w-0 flex-1 basis-32 max-sm:order-2 max-sm:basis-0">
            <h1 className="font-sans text-lg font-semibold text-ink">
              {readOnly ? (
                <span className="block truncate" title={sop.meta.title || "SOP tanpa judul"}>
                  {sop.meta.title || "SOP tanpa judul"}
                </span>
              ) : (
                <input
                  className="w-full truncate rounded-md border border-transparent bg-transparent px-1.5 py-0.5 font-sans text-lg font-semibold text-ink hover:border-line-strong focus:border-action focus:bg-surface"
                  aria-label="Judul SOP (klik untuk mengganti nama)"
                  placeholder="SOP tanpa judul"
                  value={sop.meta.title}
                  title={sop.meta.title}
                  onChange={(e) => apply((s) => ops.updateMeta(s, { title: e.target.value }))}
                />
              )}
            </h1>
            {sop.status !== "draft" && (
              <button
                type="button"
                data-sop-status={sop.status}
                className="flex max-w-full items-center gap-1.5 rounded px-0 text-left text-xs text-muted hover:text-ink hover:underline"
                onClick={() => setTab("pengesahan")}
                title={reading ? undefined : "Buka Pengesahan dan revisi"}
                disabled={reading}
              >
                <span aria-hidden className={cx("size-2 shrink-0 rounded-full", sop.status === "published" ? "bg-ok" : sop.status === "obsolete" ? "bg-danger" : "bg-[#d98a00]")} />
                <span className="truncate">
                  {DOC_STATUS_LABEL[sop.status]}
                  {pending && ` · ${pending.accountId === account?.id ? "menunggu Anda" : pending.name}`}
                </span>
              </button>
            )}
            </div>
            {docRecord && (
              <>
                <button
                  type="button"
                  data-drafts-trigger
                  className="btn min-h-9 shrink-0 max-sm:hidden border-0 bg-action-soft px-2.5 text-sm text-ink hover:bg-head"
                  onClick={() => setOverlay((o) => (o === "drafts" ? null : "drafts"))}
                  aria-label="Kelola draf dan versi"
                  aria-expanded={overlay === "drafts"}
                  title="Kelola draf dan versi"
                >
                  <span className="max-w-[10rem] truncate">{draftChipLabel}</span>
                  <IconChevron dir="down" size={12} />
                </button>
              </>
            )}
            {/* Status simpan hanya untuk pembaca layar. Kegagalan tampil sebagai pesan galat di bawah topbar. */}
            {saveStatus !== "memuat" && (
              <span role="status" className="sr-only" data-save-status={saveStatus}>
                {saveStatus === "menyimpan" ? "Menyimpan…" : saveStatus === "gagal" ? "Gagal menyimpan" : "Tersimpan"}
              </span>
            )}
            <div className="flex shrink-0 items-center gap-2 max-sm:hidden">

              {canShare(docRecord, account) && (
                <button type="button" className="btn min-h-9 px-3 text-sm max-sm:order-6" onClick={() => setOverlay("share")}>
                  Bagikan
                </button>
              )}

              <span className="max-sm:order-3 lg:hidden">
                <button
                  type="button"
                  className="btn btn-icon min-h-9 w-9"
                  aria-label="Buka pengaturan"
                  onClick={() => setOverlay("settings")}
                >
                  <IconSliders />
                </button>
              </span>

              <span className={showingDoc ? "max-sm:order-7 max-sm:ml-auto" : "max-sm:hidden"}><button
                type="button"
                className={cx("btn min-h-9 px-3.5 text-sm", showingDoc && !isDecider && "btn-primary")}
                onClick={showingDoc ? printNow : () => setTab("pratinjau")}
                title={showingDoc ? "Cetak (Ctrl+P)" : "Buka pratinjau dokumen"}
              >
                {showingDoc ? "Cetak / Simpan PDF" : "Pratinjau & Cetak"}
              </button></span>
            </div>
            <div className="relative order-3 shrink-0 sm:hidden" onKeyDown={(e) => e.key === "Escape" && setMoreOpen(false)}>
              <button type="button" className="btn btn-icon min-h-9 w-9" data-drafts-trigger aria-label="Menu lainnya" aria-expanded={moreOpen} onClick={() => { setOverlay(null); setMoreOpen((o) => !o); }}>
                <IconMore />
              </button>
              {moreOpen && (
                <>
                  <button type="button" aria-label="Tutup menu" tabIndex={-1} className="fixed inset-0 z-30 cursor-default" onClick={() => setMoreOpen(false)} />
                  <div className="absolute right-0 top-full z-40 mt-1.5 w-60 rounded-xl border border-line bg-surface p-2 shadow-lg">
                    {docRecord && (
                      <button type="button" data-drafts-trigger className="pop-row min-h-11 text-sm" onClick={() => { setMoreOpen(false); setOverlay("drafts"); }}>
                        Versi: {draftChipLabel}
                      </button>
                    )}
                    {canShare(docRecord, account) && (
                      <button type="button" className="pop-row min-h-11 text-sm" onClick={() => { setMoreOpen(false); setOverlay("share"); }}>Bagikan</button>
                    )}
                    <button type="button" className="pop-row min-h-11 text-sm" onClick={() => { setMoreOpen(false); setOverlay("settings"); }}>Pengaturan</button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          aria-label="Pilih berkas JSON SOP"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) importFile(f);
            e.target.value = "";
          }}
        />

        <ToastHost />

        {notice && (
          <div
            role={notice.kind === "error" ? "alert" : "status"}
            className={cx(
              "no-print mx-auto flex max-w-[1500px] items-start justify-between gap-4 px-4 py-2 sm:px-6",
              notice.kind === "error" ? "bg-danger-soft text-danger" : "bg-action-soft text-ink",
            )}
          >
            <p>{notice.text}</p>
            <button className="btn btn-icon shrink-0" aria-label="Tutup pesan" onClick={() => setNotice(null)}>
              <IconClose />
            </button>
          </div>
        )}

        {viewed && showingDoc && (
          <div className="no-print bg-decision-soft">
            <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2 text-sm text-ink sm:px-6">
              <p>Menampilkan versi v{viewed.version} (hanya baca).</p>
              <button type="button" className="btn min-h-9 text-sm" onClick={() => setViewId(null)}>Kembali ke dokumen</button>
            </div>
          </div>
        )}

        <main id="konten" tabIndex={-1} className={`mx-auto px-4 py-6 outline-none sm:px-6 ${showSplit ? "max-w-[1800px] xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] xl:items-start xl:gap-5" : "max-w-[1500px]"}`}>
          {/* kolom form = wadah (container): tata letak form mengikuti lebar kolom ini, bukan lebar layar */}
          <div className="@container min-w-0">
          {reading && (
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start xl:grid-cols-[minmax(0,1fr)_340px] print:block">
              <div className="@container min-w-0">
                {readView === "dokumen" || viewed ? (
                  <DocumentPreview reading sop={viewed?.sop ?? sop} onFix={() => undefined} ownerName={docRecord?.ownerName ?? ""} printedBy={account?.name ?? ""} />
                ) : (
                  <div className="no-print"><FlowchartPanel sop={sop} selectedId={null} onSelect={() => undefined} /></div>
                )}
              </div>
              <div className="no-print lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-auto">
                <ApprovalCard
                  sop={sop}
                  account={account}
                  audit={workspace.audit.filter((e) => e.docId === id)}
                  decide={!viewed && isDecider && pending ? pending.stage : null}
                  canWithdraw={!viewed && (sop.status === "review" || sop.status === "approved") && account?.id === ownerAccountId}
                  canRevise={!viewed && canRevise && sop.status === "published"}
                  onDecide={handlers.decide}
                  onWithdraw={handlers.withdraw}
                  onRevise={() => setRevising(true)}
                  onOpenSettings={() => setOverlay("settings")}
                  revokedReason={docRecord?.versions.find((v) => v.label === "Dicabut")?.note}
                />
              </div>
            </div>
          )}

          {!reading && tab === "prosedur" && (
            <div id="panel-prosedur" role="tabpanel" aria-labelledby="tab-prosedur">
              <div className={cx("no-print mb-4 flex gap-1 @min-[1024px]:hidden", flowBeside && "hidden")} role="group" aria-label="Tampilan">
                <button
                  className={cx("btn flex-1", view === "tabel" && "btn-primary")}
                  aria-pressed={view === "tabel"}
                  onClick={() => setView("tabel")}
                >
                  Isi langkah
                </button>
                <button
                  className={cx("btn flex-1", view === "diagram" && "btn-primary")}
                  aria-pressed={view === "diagram"}
                  onClick={() => setView("diagram")}
                >
                  Flowchart
                </button>
              </div>
              <div className={cx("grid grid-cols-[minmax(0,1fr)] gap-8", !flowBeside && "@min-[1024px]:grid-cols-[minmax(0,5fr)_minmax(0,4fr)]")}>
                <div className={cx(view === "tabel" || flowBeside ? "block" : "hidden", "@min-[1024px]:block")}>
                  <StepsPanel sop={sop} selectedId={selectedId} onSelect={setSelectedId} readOnly={readOnly} />
                </div>
                <div className={flowBeside ? "hidden" : cx(view === "diagram" ? "block" : "hidden", "@min-[1024px]:sticky @min-[1024px]:top-20 @min-[1024px]:block @min-[1024px]:self-start")}>
                  <FlowchartPanel sop={sop} selectedId={selectedId} onSelect={selectFromChart} onRoute={readOnly ? undefined : routeLine} />
                </div>
              </div>
            </div>
          )}

          {!reading && tab === "identitas" && (
            <div id="panel-identitas" role="tabpanel" aria-labelledby="tab-identitas">
              <MetaForm sop={sop} ownerName={docRecord?.ownerName ?? account?.name ?? ""} readOnly={readOnly} />
            </div>
          )}

          {!reading && tab === "dasar" && (
            <div id="panel-dasar" role="tabpanel" aria-labelledby="tab-dasar">
              <BasisForm sop={sop} readOnly={readOnly} />
            </div>
          )}

          {!reading && tab === "pengesahan" && (
            <div id="panel-pengesahan" role="tabpanel" aria-labelledby="tab-pengesahan">
              <ApprovalForm
                sop={sop}
                account={account}
                readOnly={readOnly}
                canSubmit={canSubmitApproval}
                onSubmit={handlers.submit}
                onDecision={handlers.decide}
              onWithdraw={handlers.withdraw}
                onCreateVersion={handlers.createVersion}
                canRevise={canRevise}
                revokedReason={docRecord?.versions.find((v) => v.label === "Dicabut")?.note}
                issues={issues}
                onGo={goToIssue}
                onOpenSettings={() => setOverlay("settings")}
                audit={workspace.audit.filter((e) => e.docId === sop.id)}
              />
            </div>
          )}

          {!reading && tab === "pratinjau" && (
            <div id="panel-pratinjau" role="tabpanel" aria-labelledby="tab-pratinjau" className="@container">
              <div className="sm:hidden"><button type="button" className="btn btn-primary no-print mb-3 min-h-11 w-full" onClick={printNow}>Cetak / Simpan PDF</button></div>
              <div className="grid gap-6 @min-[1100px]:grid-cols-[minmax(0,1fr)_340px] @min-[1100px]:items-start @min-[1100px]:gap-7 print:block">
                <div className="min-w-0">
                  <DocumentPreview sop={viewed?.sop ?? sop} onFix={viewed ? () => setViewId(null) : goToField} ownerName={docRecord?.ownerName ?? account?.name ?? ""} printedBy={account?.name ?? ""} />
                </div>
                <DocumentRail
                  className="order-first @min-[1100px]:sticky @min-[1100px]:top-20 @min-[1100px]:order-none @min-[1100px]:max-h-[calc(100vh-6rem)] @min-[1100px]:overflow-auto"
                  info={docInfo(viewed?.sop ?? sop)}
                  actorCount={(viewed?.sop ?? sop).actors.length}
                  issues={viewed ? [] : issues}
                  tab={railTab}
                  onTab={setRailTab}
                  onGo={goToIssue}
                  confirming={confirmPrint}
                  onPrintAnyway={doPrint}
                  onDismiss={() => setConfirmPrint(false)}
                  onView={(patch) => apply((cur) => ops.updateView(cur, patch))}
                  onReset={() => apply((cur) => ops.resetView(cur))}
                  readOnly={readOnly || !!viewed}
                />
              </div>
            </div>
          )}
          </div>
          {showSplit && (
            <aside aria-label="Dokumen langsung" className="no-print sticky top-20 max-h-[calc(100vh-6rem)] min-w-0 overflow-auto rounded-xl bg-head p-3">
              {tab === "prosedur" ? (
                <FlowchartPanel sop={sop} selectedId={selectedId} onSelect={selectFromChart} onRoute={readOnly ? undefined : routeLine} embedded />
              ) : (
                <DocumentPreview sop={sop} onFix={goToField} ownerName={docRecord?.ownerName ?? account?.name ?? ""} printedBy={account?.name ?? ""} syncPage={tab === "dasar" ? "basis" : tab === "identitas" || tab === "pengesahan" ? "cover" : null} activeField={activeField} />
              )}
            </aside>
          )}
        </main>
      </div>

      {revising && sop.status === "published" && <RevisionDialog version={sop.meta.version} onClose={() => setRevising(false)} onCreate={handlers.createVersion} />}
      {showGuide && <Panduan onClose={() => setShowGuide(false)} />}
      {popovers}
    </div>
  );
}
