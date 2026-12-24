"use client";

import { useEffect, useState } from "react";
import { LogoMark } from "./Logo";

const SLOW_MS = 8000;

/** Layar memuat bermerek: logo berdenyut pelan dan batang tipis. Bila terlalu lama, tawarkan coba lagi. */
export default function LoadingScreen({ label = "Memuat…", onRetry }: { label?: string; onRetry?: () => void }) {
  const [slow, setSlow] = useState(false);
  const [round, setRound] = useState(0);
  useEffect(() => {
    setSlow(false);
    const timer = window.setTimeout(() => setSlow(true), SLOW_MS);
    return () => window.clearTimeout(timer);
  }, [round]);

  return (
    <main role="status" className="grid min-h-screen place-items-center bg-paper p-8">
      <div className="flex flex-col items-center gap-5">
        <LogoMark className="h-14 w-auto motion-safe:animate-pulse" style={{ color: "var(--color-ink)" }} />
        <div className="loading-bar" aria-hidden />
        <p className="text-sm text-muted">{label}</p>
        {slow && onRetry && (
          <div className="grid justify-items-center gap-2 text-center">
            <p className="text-sm text-muted">Lebih lama dari biasanya.</p>
            <button type="button" className="btn" onClick={() => { setRound((n) => n + 1); onRetry(); }}>Coba lagi</button>
          </div>
        )}
      </div>
    </main>
  );
}
