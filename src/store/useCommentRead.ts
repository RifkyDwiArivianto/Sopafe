"use client";

import { useCallback, useEffect, useState } from "react";
import type { CommentEntry } from "./workspace";

/** Komentar dan balasan dari orang lain; tulisan sendiri tidak pernah dihitung "baru". */
export const countFromOthers = (comments: CommentEntry[], me: string) =>
  comments.reduce((n, c) => n + (c.author !== me ? 1 : 0) + c.replies.filter((r) => r.author !== me).length, 0);

/** Jumlah komentar yang belum dibaca akun ini pada satu dokumen, disimpan di database (berlaku lintas perangkat). */
export function useCommentRead(docId: string, comments: CommentEntry[], me: string) {
  const [seen, setSeen] = useState<Record<string, number> | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/preferences")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => alive && data && setSeen(data.seen ?? {}))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [me]);

  const total = countFromOthers(comments, me);
  const unread = seen ? Math.max(0, total - (seen[docId] ?? 0)) : 0;

  const markSeen = useCallback(() => {
    if (!seen || total <= (seen[docId] ?? 0)) return;
    setSeen({ ...seen, [docId]: total });
    void fetch("/api/preferences", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ seen: { docId, count: total } }) }).catch(() => undefined);
  }, [seen, total, docId]);

  return { unread, markSeen };
}
