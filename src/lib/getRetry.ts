/** Permintaan baca (GET): gangguan sesaat dicoba ulang otomatis, dan yang macet bisa dibatalkan lalu diulang. */
let controller = new AbortController();
const DELAYS = [700, 2000];
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const isAbort = (error: unknown) => error instanceof Error && error.name === "AbortError";

/** Dipanggil tombol "Coba lagi" di layar memuat. */
export function abortPendingGets(): void {
  controller.abort();
  controller = new AbortController();
}

export async function getRetry(url: string): Promise<Response> {
  const { signal } = controller;
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(url, { cache: "no-store", signal });
      if (response.status < 500 || attempt >= DELAYS.length) return response;
    } catch (error) {
      if (isAbort(error) || attempt >= DELAYS.length) throw error;
    }
    await wait(DELAYS[attempt]);
  }
}
