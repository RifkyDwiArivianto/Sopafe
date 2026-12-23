/**
 * Daftar akun contoh di halaman masuk. Hanya tampil bila NEXT_PUBLIC_DEMO=1.
 * Harus sama dengan akun yang dibuat scripts/seed-demo.mjs. Akun admin sengaja tidak dicantumkan.
 */
const PASSWORD = "DemoSop2026!#1234";

const UTAMA = [
  { name: "Rina Maharani", title: "SPV Kesekretariatan", email: "rina@nusantaramitra.example" },
  { name: "Hendra Wijaya", title: "Manager Kesekretariatan", email: "hendra@nusantaramitra.example" },
  { name: "Bambang Prasetyo", title: "Direktur", email: "bambang@nusantaramitra.example" },
];

const LAINNYA = [
  { name: "Dewi Lestari", title: "SPV Keuangan", email: "dewi@nusantaramitra.example" },
  { name: "Agus Santoso", title: "Manager Keuangan", email: "agus@nusantaramitra.example" },
  { name: "Siti Aminah", title: "SPV Pelayanan Publik", email: "siti@nusantaramitra.example" },
  { name: "Rizal Pratama", title: "Manager Pelayanan Publik", email: "rizal@nusantaramitra.example" },
  { name: "Nadia Kusuma", title: "SPV SDM", email: "nadia@nusantaramitra.example" },
  { name: "Ahmad Fauzi", title: "Manager SDM", email: "ahmad@nusantaramitra.example" },
];

export default function DemoAccounts({ onPick }: { onPick: (email: string, password: string) => void }) {
  const item = (user: (typeof UTAMA)[number]) => (
    <li key={user.email}>
      <button
        type="button"
        className="flex min-h-11 w-full flex-col rounded-lg border border-line px-3 py-2 text-left hover:bg-paper"
        onClick={() => onPick(user.email, PASSWORD)}
      >
        <span className="font-medium">{user.title}</span>
        <span className="text-sm text-muted">{user.name}</span>
        <span className="text-sm break-all text-muted">{user.email}</span>
      </button>
    </li>
  );

  return (
    <section aria-labelledby="demo-heading" className="mt-6 border-t border-line pt-4">
      <h2 id="demo-heading" className="font-semibold">Akun demo</h2>
      <p className="mt-1 text-sm text-muted">
        Pilih akun untuk mengisi formulir, lalu tekan Masuk. Kata sandi semua akun: <code className="block break-all">{PASSWORD}</code>
      </p>
      <ul className="mt-3 grid gap-2">{UTAMA.map(item)}</ul>
      <details className="mt-3">
        <summary className="cursor-pointer text-sm font-medium">Akun unit lain</summary>
        <ul className="mt-3 grid gap-2">{LAINNYA.map(item)}</ul>
      </details>
    </section>
  );
}
