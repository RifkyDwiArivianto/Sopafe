"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/store/useSession";
import { LogoMark } from "@/features/brand/Logo";
import DemoEmailField from "./DemoAccounts";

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
            <p className="mt-2 text-muted">{IS_DEMO ? "Ini versi demo. Klik kolom email untuk memilih akun." : "Gunakan akun yang dibuat oleh administrator."}</p>
            {IS_DEMO && (
              <p className="mt-3 rounded-lg border border-line bg-paper p-3 text-sm text-muted">
                Data demo dikembalikan ke awal setiap hari sekitar pukul 00.00–01.00 WIB. Jangan simpan SOP penting di sini.
              </p>
            )}
          </header>

          {!ready || account ? (
            <p role="status" className="mt-6 text-sm text-muted">
              {account ? "Mengalihkan ke editor…" : "Memeriksa sesi…"}
            </p>
          ) : (
            <form className="mt-6 grid gap-4" onSubmit={submit}>
              {IS_DEMO ? (
                <DemoEmailField
                  value={email}
                  onChange={setEmail}
                  onPick={(nextEmail, nextPassword) => {
                    setEmail(nextEmail);
                    setPassword(nextPassword);
                    setError(null);
                  }}
                />
              ) : (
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
              )}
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

          {!IS_DEMO && (
            <p className="mt-6 border-t border-line pt-4 text-sm text-muted">
              Belum punya akun atau lupa kata sandi? Hubungi administrator. Kata sandi hanya bisa diatur ulang oleh administrator.
            </p>
          )}

          <a href="https://github.com/RifkyDwiArivianto/Sopafe" target="_blank" rel="noreferrer" className="btn mt-4 flex min-h-11 w-full items-center justify-center gap-2">
            {/* Ikon mark-github dari @primer/octicons (MIT) */}
            <svg aria-hidden="true" viewBox="0 0 16 16" width="18" height="18" fill="currentColor">
              <path d="M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.985-.281.765 0 1.39.094 1.953.265.484-.437 1.344-.765 1.969-.687.218.422.25 1.515.046 2.047.5.593.766 1.39.766 2.203 0 1.922-1.453 3.375-3.547 3.64.531.344.89 1.094.89 1.954v1.625c0 .468.391.734.86.547C13.781 14.359 16 11.53 16 8.03 16 3.61 12.406 0 7.984 0 3.563 0 0 3.61 0 8.031a7.88 7.88 0 0 0 5.172 7.422c.422.156.828-.125.828-.547v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656" />
            </svg>
            Lihat kode di GitHub
          </a>
        </div>
      </div>
    </main>
  );
}
