/**
 * Daftar akun contoh di halaman masuk. Hanya tampil bila NEXT_PUBLIC_DEMO=1.
 * Harus sama dengan akun yang dibuat scripts/seed-demo.mjs. Akun admin sengaja tidak dicantumkan.
 */
const PASSWORD = "DemoSop2026!#1234";

const AKUN = [
  {
    unit: "Direksi",
    users: [
      { name: "Ratna Kusumaningrum", title: "Direktur", email: "ratna@nusantaramitra.example" },
    ],
  },
  {
    unit: "Kesekretariatan",
    users: [
      { name: "Laras Wulandari", title: "SPV", email: "laras@nusantaramitra.example" },
      { name: "Bagus Prakoso", title: "Manager", email: "bagus@nusantaramitra.example" },
    ],
  },
  {
    unit: "Keuangan",
    users: [
      { name: "Sekar Ayuningtyas", title: "SPV", email: "sekar@nusantaramitra.example" },
      { name: "Danang Wibowo", title: "Manager", email: "danang@nusantaramitra.example" },
    ],
  },
  {
    unit: "Pelayanan Publik",
    users: [
      { name: "Endah Puspitasari", title: "SPV", email: "endah@nusantaramitra.example" },
      { name: "Wahyu Nugroho", title: "Manager", email: "wahyu@nusantaramitra.example" },
    ],
  },
  {
    unit: "SDM",
    users: [
      { name: "Ratri Handayani", title: "SPV", email: "ratri@nusantaramitra.example" },
      { name: "Galih Saputro", title: "Manager", email: "galih@nusantaramitra.example" },
    ],
  },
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
        {AKUN.map((group) => (
          <optgroup key={group.unit} label={group.unit}>
            {group.users.map((user) => (
              <option key={user.email} value={user.email}>
                {user.title} · {user.name}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <p className="mt-2 text-sm text-muted">Email dan kata sandi terisi otomatis. Tinggal tekan Masuk.</p>
    </div>
  );
}
