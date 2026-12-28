"use client";

import { useEffect, useState, type KeyboardEvent } from "react";

/**
 * Kolom email dengan daftar akun contoh. Dipakai halaman masuk hanya bila NEXT_PUBLIC_DEMO=1.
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

type Props = { value: string; onChange: (email: string) => void; onPick: (email: string, password: string) => void };

export default function DemoEmailField({ value, onChange, onPick }: Props) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("");
  const [active, setActive] = useState(-1);

  const query = filter.trim().toLowerCase();
  const groups = AKUN.map((group) => ({
    unit: group.unit,
    users: group.users.filter((user) => `${user.name} ${user.title} ${user.email} ${group.unit}`.toLowerCase().includes(query)),
  })).filter((group) => group.users.length > 0);
  const flat = groups.flatMap((group) => group.users);
  const shown = open && flat.length > 0;

  useEffect(() => {
    if (shown && active >= 0) document.getElementById(`demo-option-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [shown, active]);

  const show = () => {
    setOpen(true);
    setFilter("");
    setActive(-1);
  };

  const pick = (email: string) => {
    onPick(email, PASSWORD);
    setOpen(false);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!shown) return show();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((index) => (index < 0 && step < 0 ? flat.length - 1 : (index + step + flat.length) % flat.length));
    } else if (event.key === "Enter" && shown && flat[active]) {
      event.preventDefault();
      pick(flat[active].email);
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  };

  let index = -1;
  return (
    <div className="relative">
      <label htmlFor="login-email" className="label">Email</label>
      <input
        id="login-email"
        className="field"
        type="email"
        role="combobox"
        aria-expanded={shown}
        aria-controls="demo-options"
        aria-autocomplete="list"
        aria-activedescendant={shown && active >= 0 ? `demo-option-${active}` : undefined}
        autoComplete="off"
        placeholder="Pilih akun demo atau ketik email"
        required
        value={value}
        onFocus={show}
        onClick={() => !open && show()}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        onChange={(event) => {
          onChange(event.target.value);
          setFilter(event.target.value);
          setOpen(true);
          setActive(-1);
        }}
      />
      {shown && (
        <div
          id="demo-options"
          role="listbox"
          aria-label="Akun demo"
          className="absolute inset-x-0 top-full z-20 mt-1 max-h-64 overflow-y-auto rounded-lg border border-line bg-surface py-1 shadow-lg"
          onMouseDown={(event) => event.preventDefault()}
        >
          {groups.map((group) => (
            <div key={group.unit} role="group" aria-label={group.unit}>
              <p aria-hidden="true" className="px-3 pt-2 pb-1 text-xs font-semibold tracking-wide text-muted uppercase">{group.unit}</p>
              {group.users.map((user) => {
                index += 1;
                const i = index;
                return (
                  <div
                    key={user.email}
                    id={`demo-option-${i}`}
                    role="option"
                    aria-selected={i === active}
                    className={`cursor-pointer px-3 py-2 hover:bg-action-soft ${i === active ? "bg-action-soft" : ""}`}
                    onClick={() => pick(user.email)}
                  >
                    <span className="font-medium">{user.name}</span>
                    <span className="text-muted"> · {user.title}</span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
