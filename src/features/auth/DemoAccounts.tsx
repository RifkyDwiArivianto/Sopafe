/**
 * Daftar akun contoh di halaman masuk. Hanya tampil bila NEXT_PUBLIC_DEMO=1.
 * Harus sama dengan akun yang dibuat scripts/seed-demo.mjs. Akun admin sengaja tidak dicantumkan.
 */
const PASSWORD = "DemoSop2026!#1234";

const AKUN = [
  { name: "Rina Maharani", title: "SPV Kesekretariatan", email: "rina@nusantaramitra.example" },
  { name: "Hendra Wijaya", title: "Manager Kesekretariatan", email: "hendra@nusantaramitra.example" },
  { name: "Bambang Prasetyo", title: "Direktur", email: "bambang@nusantaramitra.example" },
  { name: "Dewi Lestari", title: "SPV Keuangan", email: "dewi@nusantaramitra.example" },
  { name: "Agus Santoso", title: "Manager Keuangan", email: "agus@nusantaramitra.example" },
  { name: "Siti Aminah", title: "SPV Pelayanan Publik", email: "siti@nusantaramitra.example" },
  { name: "Rizal Pratama", title: "Manager Pelayanan Publik", email: "rizal@nusantaramitra.example" },
  { name: "Nadia Kusuma", title: "SPV SDM", email: "nadia@nusantaramitra.example" },
  { name: "Ahmad Fauzi", title: "Manager SDM", email: "ahmad@nusantaramitra.example" },
];

export default function DemoAccounts({ onPick }: { onPick: (email: string, password: string) => void }) {
  return (
    <div className="mt-6 border-t border-line pt-4">
      <label htmlFor="demo-account" className="label">Akun demo</label>
      <select
        id="demo-account"
        className="field"
        defaultValue=""
        onChange={(event) => onPick(event.target.value, event.target.value ? PASSWORD : "")}
      >
        <option value="">Pilih akun…</option>
        {AKUN.map((user) => (
          <option key={user.email} value={user.email}>
            {user.title} · {user.name}
          </option>
        ))}
      </select>
      <p className="mt-2 text-sm text-muted">Email dan kata sandi terisi otomatis. Tinggal tekan Masuk.</p>
    </div>
  );
}
