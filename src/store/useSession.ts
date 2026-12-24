"use client";

import { useCallback, useEffect, useState } from "react";
import { setAccountDirectory, type Account } from "@/domain/accounts";
import { abortPendingGets, getRetry, isAbort } from "@/lib/getRetry";

interface SessionResponse {
  account: Account | null;
}

interface AccountsResponse {
  accounts: Account[];
}

async function responseError(response: Response, fallback: string): Promise<string> {
  const body: unknown = await response.json().catch(() => null);
  return typeof body === "object" && body !== null && "error" in body && typeof body.error === "string"
    ? body.error
    : fallback;
}

async function loadAccounts(): Promise<Account[]> {
  const response = await getRetry("/api/accounts");
  if (!response.ok) throw new Error(await responseError(response, "Daftar akun tidak bisa dimuat."));
  const body = (await response.json()) as AccountsResponse;
  setAccountDirectory(body.accounts);
  return body.accounts;
}

export interface SessionState {
  ready: boolean;
  account: Account | null;
  error: string | null;
  retry: () => void;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshAccounts: () => Promise<Account[]>;
  updateProfile: (name: string) => Promise<void>;
  markSignature: (has: boolean) => void;
}

export function useSession(): SessionState {
  const [ready, setReady] = useState(false);
  const [account, setAccount] = useState<Account | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let aborted = false;
    getRetry("/api/auth/session")
      .then(async (response) => {
        if (!response.ok) throw new Error(await responseError(response, "Sesi tidak bisa diperiksa."));
        return (await response.json()) as SessionResponse;
      })
      .then(async (session) => {
        if (session.account) await loadAccounts();
        else setAccountDirectory([]);
        if (!cancelled) setAccount(session.account);
      })
      .catch((cause: unknown) => {
        aborted = isAbort(cause);
        if (!cancelled && !isAbort(cause)) setError(cause instanceof Error ? cause.message : "Server tidak dapat dihubungi.");
      })
      .then(() => {
        /* dibatalkan oleh "Coba lagi": belum siap, permintaan baru sedang berjalan */
        if (!cancelled && !aborted) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    abortPendingGets();
    setReady(false);
    setError(null);
    setAttempt((n) => n + 1);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    setError(null);
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!response.ok) {
      const message = await responseError(response, "Tidak bisa masuk.");
      setError(message);
      throw new Error(message);
    }
    const body = (await response.json()) as SessionResponse;
    setAccount(body.account);
    await loadAccounts();
  }, []);

  const logout = useCallback(async () => {
    const response = await fetch("/api/auth/logout", { method: "POST" });
    if (!response.ok) throw new Error(await responseError(response, "Tidak bisa keluar."));
    setAccount(null);
    setAccountDirectory([]);
  }, []);

  const refreshAccounts = useCallback(() => loadAccounts(), []);

  const updateProfile = useCallback(async (name: string) => {
    const response = await fetch("/api/accounts/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (!response.ok) throw new Error(await responseError(response, "Profil tidak bisa disimpan."));
    const body = (await response.json()) as SessionResponse;
    setAccount(body.account);
    await loadAccounts();
  }, []);

  const markSignature = useCallback((has: boolean) => setAccount((current) => (current ? { ...current, hasSignature: has } : current)), []);

  return { ready, account, error, retry, login, logout, refreshAccounts, updateProfile, markSignature };
}
