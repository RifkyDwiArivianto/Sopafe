"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { canCreateSop } from "@/domain/accounts";
import NoSopScreen from "@/features/home/NoSopScreen";
import { pickStartDoc } from "@/store/access";
import { dataAccess, SessionExpiredError } from "@/store/dataAccess";
import { createBlankSopId } from "@/store/persistence";
import { useSession } from "@/store/useSession";
import LoadingScreen from "@/features/brand/LoadingScreen";
import ErrorScreen from "@/features/brand/ErrorScreen";
import { abortPendingGets, isAbort } from "@/lib/getRetry";

export default function DirectEditorEntry() {
  const router = useRouter();
  const { ready, account, error: sessionError, retry: retrySession } = useSession();
  const [failed, setFailed] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [empty, setEmpty] = useState(false);

  useEffect(() => {
    if (!ready || sessionError) return;
    if (!account) {
      router.replace("/masuk");
      return;
    }
    let cancelled = false;
    /* id terakhir dipakai hanya bila masih boleh diakses akun ini; kalau tidak: yang menunggu keputusan, lalu yang terbaru */
    Promise.all([dataAccess.lastSopId(account.id), dataAccess.loadWorkspace(account)])
      .then(async ([last, ws]) => {
        const found = pickStartDoc(ws, account, last);
        if (!found && !canCreateSop(account)) {
          if (!cancelled) setEmpty(true);
          return;
        }
        const target = found ?? (await createBlankSopId());
        if (!cancelled) router.replace(`/editor/${encodeURIComponent(target)}`);
      })
      .catch((error: unknown) => {
        if (cancelled || isAbort(error)) return;
        if (error instanceof SessionExpiredError) router.replace("/masuk");
        else setFailed(error instanceof Error ? error.message : "Data tidak bisa dimuat.");
      });
    return () => {
      cancelled = true;
    };
  }, [account, ready, router, sessionError, attempt]);

  const retry = () => {
    setFailed(null);
    if (!account) return retrySession();
    abortPendingGets();
    setAttempt((n) => n + 1);
  };

  if (empty && account) return <NoSopScreen account={account} />;

  if (sessionError || failed) return <ErrorScreen message={sessionError ?? failed!} onRetry={retry} />;

  return <LoadingScreen label="Membuka editor…" onRetry={retry} />;
}
