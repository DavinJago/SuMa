"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Scale, Users, Tag, FileSpreadsheet, Settings, Recycle, Leaf, LogOut, Menu, X, MessageCircle } from "lucide-react";
import { logout } from "@/app/login/actions";
import { formatNumber, initials } from "@/utils/format";

const NAV = [
  { href: "/dashboard", label: "Ringkasan", icon: LayoutDashboard },
  { href: "/transaksi", label: "Transaksi", icon: Scale },
  { href: "/nasabah", label: "Nasabah", icon: Users },
  { href: "/jenis-sampah", label: "Jenis Sampah", icon: Tag },
  { href: "/laporan", label: "Laporan", icon: FileSpreadsheet },
  { href: "/pengaturan", label: "Pengaturan", icon: Settings },
];

export default function ShellFrame({ title, userName, monthKg, waConnected, children }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <div className="flex h-dvh overflow-hidden">
      {open && <div className="fixed inset-0 z-30 bg-emerald-950/30 lg:hidden" onClick={() => setOpen(false)} aria-hidden="true" />}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-emerald-100 bg-white transition-transform lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-20 items-center gap-3 border-b border-emerald-100 px-6">
          <span className="grid size-10 place-items-center rounded-xl bg-emerald-600 text-white shadow-sm">
            <Recycle size={22} aria-hidden="true" />
          </span>
          <span className="text-lg font-bold text-emerald-800">RKS Sukomulyo Mandiri</span>
          <button type="button" aria-label="Tutup menu" onClick={() => setOpen(false)} className="ml-auto rounded-lg p-1.5 text-slate-500 lg:hidden">
            <X size={18} />
          </button>
        </div>

        <nav aria-label="Menu utama" className="flex-1 overflow-y-auto px-4 py-5">
          <p className="mb-3 px-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Menu Utama</p>
          <ul className="space-y-1.5">
            {NAV.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(href + "/");
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                      active ? "bg-emerald-100/70 text-emerald-700" : "text-slate-600 hover:bg-emerald-50"
                    }`}
                  >
                    <Icon size={19} aria-hidden="true" />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="m-4 rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-emerald-950">
            <Leaf size={16} className="text-emerald-600" aria-hidden="true" />
            Bulan Ini
          </p>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            Terkumpul <strong className="text-emerald-800">{formatNumber(monthKg)} kg</strong> sampah dari nasabah bulan ini.
          </p>
          <Link href="/laporan" className="mt-3 block rounded-lg bg-emerald-600 py-2 text-center text-xs font-bold text-white hover:bg-emerald-700">
            Lihat Laporan
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-20 shrink-0 items-center gap-3 border-b border-emerald-100 bg-white/70 px-4 backdrop-blur lg:px-8">
          <button type="button" aria-label="Buka menu" onClick={() => setOpen(true)} className="rounded-lg p-2 text-slate-600 hover:bg-emerald-50 lg:hidden">
            <Menu size={22} />
          </button>
          <h1 className="truncate text-xl font-bold text-emerald-950 lg:text-2xl">{title}</h1>

          <div className="ml-auto flex items-center gap-3">
            <Link
              href="/pengaturan"
              className={`hidden items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold sm:inline-flex ${
                waConnected ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
              }`}
            >
              <MessageCircle size={14} aria-hidden="true" />
              {waConnected ? "WhatsApp terhubung" : "WhatsApp belum terhubung"}
            </Link>
            <div className="flex items-center gap-3 border-l border-emerald-100 pl-3">
              <div className="hidden text-right sm:block">
                <p className="text-sm font-bold leading-tight text-emerald-950">{userName}</p>
                <p className="text-xs text-slate-500">Admin</p>
              </div>
              <span className="grid size-10 place-items-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-700" aria-hidden="true">
                {initials(userName)}
              </span>
              <form action={logout}>
                <button type="submit" aria-label="Keluar" title="Keluar" className="rounded-lg p-2 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700">
                  <LogOut size={18} />
                </button>
              </form>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
