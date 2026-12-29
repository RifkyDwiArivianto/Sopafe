"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { canCreateSop } from "@/domain/accounts";
import MobileHome from "@/features/home/MobileHome";
import type { WorkspaceState } from "@/store/workspace";
import NoSopScreen from "@/features/home/NoSopScreen";
import { pickStartDoc, visibleDocs } from "@/store/access";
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

  const [phoneList, setPhoneList] = useState<WorkspaceState | null>(null);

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
        /* HP: mulai dari daftar SOP, bukan langsung membuka satu dokumen */
        const phone = window.matchMedia("(max-width: 1023.98px)").matches;
        if (phone && visibleDocs(ws, account).length > 0) {
          if (!cancelled) setPhoneList(ws);
          return;
        }
        const found = pickStartDoc(ws, account, last);
        /* HP hanya untuk membaca: jangan membuat SOP kosong di sana */
        if (!found && (!canCreateSop(account) || phone)) {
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

  if (phoneList && account) return <MobileHome account={account} ws={phoneList} />;

  if (empty && account) return <NoSopScreen account={account} />;

  if (sessionError || failed) return <ErrorScreen message={sessionError ?? failed!} onRetry={retry} />;

  return <LoadingScreen label="Membuka editor…" onRetry={retry} />;
}
