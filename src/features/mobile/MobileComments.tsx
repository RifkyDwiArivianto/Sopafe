"use client";

import { useRef } from "react";
import type { CommentEntry } from "@/store/workspace";

export interface CommentDraft {
  text: string;
  target: string;
  replyTo: string | null;
}
export const EMPTY_DRAFT: CommentDraft = { text: "", target: "Umum", replyTo: null };

interface Props {
  comments: CommentEntry[];
  stepCount: number;
  draft: CommentDraft;
  onDraft: (draft: CommentDraft) => void;
  onAdd: (target: string, text: string) => void;
  onReply: (commentId: string, text: string) => void;
}

/** Komentar di HP: daftar diskusi, dengan satu kotak tulis di bawah untuk komentar baru dan balasan. */
export default function MobileComments({ comments, stepCount, draft, onDraft, onAdd, onReply }: Props) {
  const input = useRef<HTMLTextAreaElement>(null);
  const replying = comments.find((c) => c.id === draft.replyTo);
  const text = draft.text.trim();
  const targets = ["Umum", "Informasi SOP", "Dokumen", ...Array.from({ length: stepCount }, (_, i) => `Langkah ${i + 1}`)];

  const send = () => {
    if (!text) return;
    if (replying) onReply(replying.id, text);
    else onAdd(draft.target, text);
    onDraft({ ...EMPTY_DRAFT, target: draft.target });
  };

  return (
    <div className="no-print flex flex-1 flex-col">
      <div className="flex-1 px-5 pb-4">
        {comments.length === 0 ? (
          <p className="py-6 text-sm text-muted">Belum ada komentar. Tulis catatan pertama di bawah.</p>
        ) : (
          <ul>
            {comments.map((c) => (
              <li key={c.id} className="border-b border-line py-3.5 break-words">
                <p className="text-sm font-semibold">{c.author}</p>
                <p className="text-xs text-muted">{c.target} · {c.date}</p>
                <p className="mt-1.5 whitespace-pre-line">{c.text}</p>
                {c.replies.length > 0 && (
                  <ul className="mt-2 grid gap-2">
                    {c.replies.map((r) => (
                      <li key={r.id} className="ml-4 rounded-lg bg-action-soft px-3 py-2 text-sm">
                        <p><span className="font-semibold">{r.author}</span> <span className="text-xs text-muted">{r.time}</span></p>
                        <p className="whitespace-pre-line">{r.text}</p>
                      </li>
                    ))}
                  </ul>
                )}
                <button
                  type="button"
                  className="min-h-11 pr-4 text-sm font-semibold text-action"
                  aria-label={`Balas komentar ${c.author}`}
                  onClick={() => {
                    onDraft({ ...draft, replyTo: c.id });
                    input.current?.focus();
                  }}
                >
                  Balas
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="sticky bottom-0 z-20 grid gap-2 border-t border-line bg-surface px-4 pt-2 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]">
        {replying ? (
          <div className="flex min-h-11 items-center justify-between gap-2 text-sm">
            <span className="min-w-0 truncate">Membalas {replying.author}</span>
            <button type="button" className="min-h-11 px-2 font-semibold text-action" onClick={() => onDraft({ ...draft, replyTo: null })}>Batal balas</button>
          </div>
        ) : (
          <label className="flex items-center gap-2 text-sm">
            <span className="shrink-0 text-muted">Tentang</span>
            <select className="field min-h-11 flex-1 text-base" value={targets.includes(draft.target) ? draft.target : "Umum"} onChange={(e) => onDraft({ ...draft, target: e.target.value })}>
              {targets.map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
        )}
        <div className="flex items-end gap-2">
          <textarea
            ref={input}
            rows={2}
            className="field min-w-0 flex-1 text-base"
            aria-label={replying ? "Isi balasan" : "Isi komentar"}
            placeholder={replying ? "Tulis balasan…" : "Tulis komentar…"}
            value={draft.text}
            onChange={(e) => onDraft({ ...draft, text: e.target.value })}
          />
          <button type="button" className="btn btn-primary min-h-12" disabled={!text} onClick={send}>Kirim</button>
        </div>
      </div>
    </div>
  );
}
