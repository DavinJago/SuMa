"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { Search, X, CircleCheck } from "lucide-react";
import Card, { CardTitle } from "@/components/ui/Card";
import { inputClass, btnPrimary, btnSoft } from "@/components/ui/styles";
import { formatRupiah, formatNumber, initials } from "@/utils/format";

export default function DepositForm({ members, wasteTypes, today, action }) {
  const [state, formAction, pending] = useActionState(action, null);
  const [query, setQuery] = useState("");
  const [member, setMember] = useState(null);
  const [typeId, setTypeId] = useState(wasteTypes[0]?.id ?? null);
  const [quantity, setQuantity] = useState("");
  const [date, setDate] = useState(today);
  const [items, setItems] = useState([]);
  const [localError, setLocalError] = useState("");

  // After a successful save, clear the form for the next deposit.
  useEffect(() => {
    if (state?.ok) {
      setItems([]);
      setMember(null);
      setQuery("");
      setQuantity("");
    }
  }, [state]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return members
      .filter((m) => m.name.toLowerCase().includes(q) || m.code.toLowerCase().includes(q) || m.phone.includes(q))
      .slice(0, 6);
  }, [query, members]);

  const type = wasteTypes.find((t) => t.id === typeId);
  const total = items.reduce((sum, i) => sum + Math.round(i.quantity * i.price), 0);

  function addItem() {
    const qty = Number(quantity.replace(",", "."));
    if (!type || !(qty > 0)) return setLocalError("Isi jumlah lebih dari 0.");
    if (type.unit === "bj" && !Number.isInteger(qty)) return setLocalError(`${type.name} dihitung per biji, isi bilangan bulat.`);
    setLocalError("");
    setItems((prev) => {
      const found = prev.find((i) => i.wasteTypeId === type.id);
      if (found) {
        return prev.map((i) => (i.wasteTypeId === type.id ? { ...i, quantity: Math.round((i.quantity + qty) * 100) / 100 } : i));
      }
      return [...prev, { wasteTypeId: type.id, name: type.name, unit: type.unit, price: type.pricePerUnit, quantity: qty }];
    });
    setQuantity("");
  }

  function reset() {
    setItems([]);
    setMember(null);
    setQuery("");
    setQuantity("");
    setLocalError("");
  }

  const payload = JSON.stringify({
    memberId: member?.id,
    date,
    items: items.map(({ wasteTypeId, quantity }) => ({ wasteTypeId, quantity })),
  });

  return (
    <form action={formAction} className="grid gap-6 lg:grid-cols-3">
      <input type="hidden" name="payload" value={payload} />

      <div className="space-y-6 lg:col-span-2">
        <Card className="p-6">
          <CardTitle title="Pilih Nasabah" />
          {member ? (
            <div className="flex items-center gap-4 rounded-xl border border-emerald-100 bg-emerald-50/40 p-4">
              <span className="grid size-11 place-items-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-700" aria-hidden="true">
                {initials(member.name)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold text-emerald-950">{member.name}</p>
                <p className="truncate text-xs text-slate-500">
                  {member.code} • {member.phone} • Saldo {formatRupiah(member.balance)}
                </p>
              </div>
              <button type="button" onClick={() => setMember(null)} className="text-sm font-semibold text-red-600 hover:underline">
                Ganti
              </button>
            </div>
          ) : (
            <div className="relative">
              <Search size={18} className="pointer-events-none absolute left-3.5 top-3 text-slate-400" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari berdasarkan kode, nama, atau nomor WhatsApp..."
                aria-label="Cari nasabah"
                className={`${inputClass} pl-10`}
              />
              {query.trim() !== "" && (
                <ul className="mt-2 divide-y divide-emerald-50 overflow-hidden rounded-xl border border-emerald-100 bg-white">
                  {matches.length === 0 && <li className="px-4 py-3 text-sm text-slate-500">Nasabah tidak ditemukan.</li>}
                  {matches.map((m) => (
                    <li key={m.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setMember(m);
                          setQuery("");
                        }}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm hover:bg-emerald-50"
                      >
                        <span className="font-semibold text-emerald-950">{m.name}</span>
                        <span className="text-xs text-slate-500">
                          {m.code} • {m.phone}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </Card>

        <Card className="p-6">
          <CardTitle title="Detail Setoran" />
          <p className="mb-2 text-sm font-medium text-slate-700">Jenis Sampah</p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
            {wasteTypes.map((t) => {
              const active = t.id === typeId;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTypeId(t.id)}
                  className={`rounded-xl border px-3 py-3 text-left transition-colors ${
                    active ? "border-emerald-600 bg-emerald-50 text-emerald-800" : "border-emerald-100 text-slate-600 hover:bg-emerald-50/60"
                  }`}
                >
                  <span className="block text-sm font-semibold leading-snug">{t.name}</span>
                  <span className="mt-0.5 block text-xs text-slate-500">
                    {formatRupiah(t.pricePerUnit)}/{t.unit}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">Jumlah ({type?.unit ?? "kg"})</span>
              <input
                type="text"
                inputMode="decimal"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addItem();
                  }
                }}
                placeholder={type?.unit === "bj" ? "contoh: 3" : "contoh: 2,5"}
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">Tanggal</span>
              <input type="date" value={date} max={today} required onChange={(e) => setDate(e.target.value)} className={inputClass} />
            </label>
          </div>
          {localError && (
            <p role="alert" className="mt-3 text-sm text-red-600">
              {localError}
            </p>
          )}
          <button type="button" onClick={addItem} className={`${btnSoft} mt-4`}>
            + Tambahkan ke daftar
          </button>
        </Card>
      </div>

      <Card className="flex flex-col p-6 lg:self-start">
        <CardTitle title="Ringkasan Setoran" />
        {items.length === 0 ? (
          <p className="py-6 text-sm text-slate-500">Belum ada sampah ditambahkan.</p>
        ) : (
          <ul className="divide-y divide-emerald-50">
            {items.map((i) => (
              <li key={i.wasteTypeId} className="flex items-start justify-between gap-3 py-3 text-sm">
                <div>
                  <p className="font-semibold text-emerald-950">{i.name}</p>
                  <p className="text-xs text-slate-500">
                    {formatNumber(i.quantity)} {i.unit} × {formatRupiah(i.price)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{formatRupiah(Math.round(i.quantity * i.price))}</span>
                  <button
                    type="button"
                    aria-label={`Hapus ${i.name}`}
                    onClick={() => setItems((prev) => prev.filter((x) => x.wasteTypeId !== i.wasteTypeId))}
                    className="rounded p-1 text-slate-400 hover:text-red-600"
                  >
                    <X size={16} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-2 flex items-baseline justify-between border-t border-emerald-100 pt-4">
          <span className="text-sm font-semibold text-slate-500">Total</span>
          <span className="text-2xl font-extrabold text-emerald-600">{formatRupiah(total)}</span>
        </div>

        {state?.error && (
          <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {state.error}
          </p>
        )}
        {state?.ok && (
          <p role="status" className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            {state.message}
          </p>
        )}

        <button type="submit" disabled={pending || !member || items.length === 0} className={`${btnPrimary} mt-5 w-full py-3`}>
          <CircleCheck size={18} aria-hidden="true" />
          {pending ? "Menyimpan..." : "Konfirmasi Setoran"}
        </button>
        <button type="button" onClick={reset} className="mt-3 py-2 text-sm font-semibold text-slate-500 hover:text-slate-700">
          Batal
        </button>
      </Card>
    </form>
  );
}
