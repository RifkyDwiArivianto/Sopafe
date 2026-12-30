"use client";

import { useEffect, useRef, useState } from "react";
import { IconClose } from "../editor/icons";
import type { CommentEntry } from "@/store/workspace";
import MobileComments, { EMPTY_DRAFT } from "./MobileComments";

/** Lembar komentar dari bawah. target: null = tertutup, "" = buka tanpa memilih sasaran. */
export default function MobileCommentSheet({ target, onClose, comments, stepCount, onAdd, onReply, onSeen }: {
  target: string | null;
  onClose: () => void;
  comments: CommentEntry[];
  stepCount: number;
  onAdd: (target: string, text: string) => void;
  onReply: (commentId: string, text: string) => void;
  onSeen: () => void;
}) {
  // disimpan di sini agar ketikan tidak hilang saat lembar ditutup
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const dialog = useRef<HTMLDialogElement>(null);
  const open = target !== null;

  useEffect(() => {
    if (open) onSeen();
  }, [open, onSeen]);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      if (target) setDraft((cur) => ({ ...cur, target, replyTo: null }));
      d.showModal();
    }
    if (!open && d.open) d.close();
  }, [open, target]);

  return (
    <dialog ref={dialog} aria-label="Komentar" onClose={onClose} className="no-print mx-auto mb-0 mt-auto h-[80dvh] w-full max-w-3xl rounded-t-2xl bg-surface p-0 text-ink backdrop:bg-black/50">
      {open && (
        <div className="flex h-full flex-col">
          <header className="flex items-center justify-between gap-2 border-b border-line py-1 pl-5 pr-2">
            <h2 className="text-lg font-semibold">Komentar ({comments.length})</h2>
            <button type="button" className="btn btn-icon min-h-11 w-11" aria-label="Tutup komentar" onClick={onClose}><IconClose /></button>
          </header>
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
            <MobileComments comments={comments} stepCount={stepCount} draft={draft} onDraft={setDraft} onAdd={onAdd} onReply={onReply} />
          </div>
        </div>
      )}
    </dialog>
  );
}
