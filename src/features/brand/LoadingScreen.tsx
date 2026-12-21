import { LogoMark } from "./Logo";

/** Layar memuat bermerek: logo berdenyut pelan dan batang tipis. `label` dibacakan pembaca layar. */
export default function LoadingScreen({ label = "Memuat…" }: { label?: string }) {
  return (
    <main role="status" className="grid min-h-screen place-items-center bg-paper p-8">
      <div className="flex flex-col items-center gap-5">
        <LogoMark className="h-14 w-auto motion-safe:animate-pulse" style={{ color: "var(--color-ink)" }} />
        <div className="loading-bar" aria-hidden />
        <p className="text-sm text-muted">{label}</p>
      </div>
    </main>
  );
}
