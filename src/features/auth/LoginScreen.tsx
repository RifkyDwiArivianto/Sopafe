"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/store/useSession";
import { LogoMark } from "@/features/brand/Logo";
import DemoAccounts from "./DemoAccounts";

const IS_DEMO = process.env.NEXT_PUBLIC_DEMO === "1";

const HIGHLIGHTS = [
  "Susun langkah, flowchart swimlane ikut tergambar",
  "Dokumen A4 berformat baku, siap cetak atau PDF",
  "Persetujuan bertingkat dengan tanda tangan dan riwayat",
];

export default function LoginScreen() {
  const router = useRouter();
  const { ready, account, error: sessionError, login } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(email, password);
      router.replace("/");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Tidak bisa masuk.");
    } finally {
      setBusy(false);
    }
  };

  // Sudah punya sesi: tidak perlu layar perantara, langsung ke editor.
  useEffect(() => {
    if (ready && account) router.replace("/");
  }, [ready, account, router]);

  return (
    <main className="grid min-h-screen lg:grid-cols-[5fr_6fr]">
      {/* Panel merek (hanya layar lebar) */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-ink p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <LogoMark className="h-9 w-auto" style={{ color: "#fff" }} />
          <span className="text-2xl font-semibold tracking-tight">Sopafe</span>
        </div>

        <div className="relative z-10 max-w-md">
          <p className="serif text-4xl leading-tight font-semibold">Susun SOP yang rapi, dari langkah pertama sampai lembar pengesahan.</p>
          <ul className="mt-8 grid gap-3 text-white/80">
            {HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-action-bright" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 text-xs tracking-[0.22em] text-white/60">SOP • FLOW • EDITOR</p>

        <LogoMark className="pointer-events-none absolute -right-16 -bottom-10 h-[26rem] w-auto opacity-[0.06]" style={{ color: "#fff" }} />
      </div>

      {/* Formulir */}
      <div className="flex items-center justify-center bg-paper p-6">
        <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 shadow-sm">
          <div className="mb-6 flex items-center gap-2.5 lg:hidden">
            <LogoMark className="h-8 w-auto" style={{ color: "var(--color-ink)" }} />
            <span className="text-xl font-semibold tracking-tight">Sopafe</span>
          </div>

          <header>
            <h1 className="serif text-3xl font-semibold">Masuk ke Sopafe</h1>
            <p className="mt-2 text-muted">{IS_DEMO ? "Ini versi demo. Pakai salah satu akun di bawah." : "Gunakan akun yang dibuat oleh administrator."}</p>
          </header>

          {!ready || account ? (
            <p role="status" className="mt-6 text-sm text-muted">
              {account ? "Mengalihkan ke editor…" : "Memeriksa sesi…"}
            </p>
          ) : (
            <form className="mt-6 grid gap-4" onSubmit={submit}>
              <div>
                <label htmlFor="login-email" className="label">Email</label>
                <input
                  id="login-email"
                  className="field"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </div>
              <div>
                <label htmlFor="login-password" className="label">Kata sandi</label>
                <input
                  id="login-password"
                  className="field"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary mt-1 min-h-11" disabled={!ready || busy}>
                {busy ? "Memeriksa akun…" : "Masuk"}
              </button>
            </form>
          )}

          {(error || sessionError) && (
            <p role="alert" className="mt-4 rounded-lg bg-danger-soft p-3 text-danger">
              {error ?? sessionError}
            </p>
          )}

          {IS_DEMO && ready && !account ? (
            <DemoAccounts
              onPick={(nextEmail, nextPassword) => {
                setEmail(nextEmail);
                setPassword(nextPassword);
                setError(null);
              }}
            />
          ) : (
            <p className="mt-6 border-t border-line pt-4 text-sm text-muted">
              Belum punya akun atau lupa kata sandi? Hubungi administrator. Kata sandi hanya bisa diatur ulang oleh administrator.
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
