import Link from "next/link";
import { Pencil, Wallet, Search } from "lucide-react";
import Shell from "@/components/layout/Shell";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Modal from "@/components/ui/Modal";
import ActionForm from "@/components/ui/ActionForm";
import { Field, inputClass, btnPrimary, btnSoft, th, td } from "@/components/ui/styles";
import { prisma } from "@/lib/prisma";
import { formatRupiah, initials, todayKey, addDaysKey, startOfDay } from "@/utils/format";
import { createMember, updateMember, withdrawBalance } from "./actions";

export const metadata = { title: "Nasabah · SuMa" };

// Always read fresh data from the database (never prerender at build time).
export const dynamic = "force-dynamic";

const PAGE_SIZE = 10;

function MemberFields({ member }) {
  return (
    <>
      <Field label="Nama lengkap">
        <input name="name" required minLength={2} maxLength={100} defaultValue={member?.name} className={inputClass} />
      </Field>
      <Field label="Nomor WhatsApp" hint="Notifikasi saldo dikirim ke nomor ini. Contoh: 081234567890">
        <input name="phone" type="tel" required defaultValue={member?.phone} className={inputClass} />
      </Field>
      <Field label="Alamat (opsional)">
        <input name="address" maxLength={255} defaultValue={member?.address ?? ""} className={inputClass} />
      </Field>
    </>
  );
}

export default async function MembersPage({ searchParams }) {
  const sp = await searchParams;
  const q = String(sp.q ?? "").trim();
  const status = sp.status === "aktif" || sp.status === "nonaktif" ? sp.status : "";
  const page = Math.max(1, Number(sp.page) || 1);

  const where = {
    ...(q && { OR: [{ name: { contains: q } }, { code: { contains: q } }, { phone: { contains: q } }] }),
    ...(status && { active: status === "aktif" }),
  };

  const [total, members, weekly] = await Promise.all([
    prisma.member.count({ where }),
    prisma.member.findMany({ where, orderBy: { code: "asc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    prisma.transaction.groupBy({
      by: ["memberId"],
      _sum: { total: true },
      where: { type: "DEPOSIT", date: { gte: startOfDay(addDaysKey(todayKey(), -6)) } },
    }),
  ]);
  const weeklyById = new Map(weekly.map((w) => [w.memberId, w._sum.total ?? 0]));
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const pageHref = (p) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status) params.set("status", status);
    params.set("page", String(p));
    return `/nasabah?${params}`;
  };

  return (
    <Shell title="Data Nasabah">
      <div className="mx-auto max-w-7xl space-y-6">
        <Card className="flex flex-wrap items-center gap-3 p-4">
          <form className="flex min-w-0 flex-1 flex-wrap items-center gap-3" role="search">
            <div className="relative min-w-52 flex-1">
              <Search size={18} className="pointer-events-none absolute left-3.5 top-3 text-slate-400" aria-hidden="true" />
              <input name="q" defaultValue={q} placeholder="Cari kode, nama, atau nomor WhatsApp..." aria-label="Cari nasabah" className={`${inputClass} pl-10`} />
            </div>
            <select name="status" defaultValue={status} aria-label="Filter status" className={`${inputClass} w-auto`}>
              <option value="">Semua status</option>
              <option value="aktif">Aktif</option>
              <option value="nonaktif">Nonaktif</option>
            </select>
            <button type="submit" className={btnSoft}>
              Cari
            </button>
          </form>
          <Modal trigger="+ Tambah Nasabah" title="Tambah Nasabah" triggerClassName={btnPrimary}>
            <ActionForm action={createMember} submitLabel="Simpan Nasabah" buttonClassName="w-full">
              <MemberFields />
            </ActionForm>
          </Modal>
        </Card>

        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[46rem]">
              <thead className="bg-emerald-50/50">
                <tr>
                  <th className={th}>Kode</th>
                  <th className={th}>Nama</th>
                  <th className={th}>Saldo (Rp)</th>
                  <th className={th}>Status</th>
                  <th className={`${th} text-right`}>Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-50">
                {members.length === 0 && (
                  <tr>
                    <td colSpan={5} className={`${td} text-center text-slate-500`}>
                      {q || status ? "Tidak ada nasabah yang cocok." : "Belum ada nasabah. Klik “Tambah Nasabah” untuk memulai."}
                    </td>
                  </tr>
                )}
                {members.map((m) => {
                  const week = weeklyById.get(m.id) ?? 0;
                  return (
                    <tr key={m.id}>
                      <td className={td}>
                        <span className="rounded-md border border-emerald-100 bg-emerald-50/50 px-2 py-1 text-xs font-semibold text-slate-600">{m.code}</span>
                      </td>
                      <td className={td}>
                        <div className="flex items-center gap-3">
                          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-700" aria-hidden="true">
                            {initials(m.name)}
                          </span>
                          <div>
                            <p className="font-bold text-emerald-950">{m.name}</p>
                            <p className="text-xs text-slate-500">{m.phone}</p>
                          </div>
                        </div>
                      </td>
                      <td className={td}>
                        <p className="font-bold text-emerald-950">{formatRupiah(m.balance)}</p>
                        <p className={`text-xs ${week > 0 ? "text-emerald-600" : "text-slate-400"}`}>
                          {week > 0 ? `+${formatRupiah(week)} minggu ini` : "Belum ada setoran minggu ini"}
                        </p>
                      </td>
                      <td className={td}>
                        <Badge tone={m.active ? "green" : "slate"}>{m.active ? "Aktif" : "Nonaktif"}</Badge>
                      </td>
                      <td className={td}>
                        <div className="flex items-center justify-end gap-2">
                          <Modal
                            trigger={<Pencil size={16} />}
                            triggerLabel={`Ubah ${m.name}`}
                            triggerClassName="rounded-lg p-2 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700"
                            title="Ubah Nasabah"
                          >
                            <ActionForm action={updateMember} submitLabel="Simpan Perubahan" buttonClassName="w-full">
                              <input type="hidden" name="id" value={m.id} />
                              <MemberFields member={m} />
                              <Field label="Status">
                                <select name="active" defaultValue={m.active ? "1" : "0"} className={inputClass}>
                                  <option value="1">Aktif</option>
                                  <option value="0">Nonaktif</option>
                                </select>
                              </Field>
                            </ActionForm>
                          </Modal>
                          <Modal
                            trigger={
                              <>
                                <Wallet size={15} aria-hidden="true" /> Tarik Saldo
                              </>
                            }
                            triggerLabel={`Tarik saldo ${m.name}`}
                            triggerClassName={`${btnSoft} py-1.5 text-xs`}
                            disabled={m.balance === 0}
                            title={`Tarik Saldo - ${m.name}`}
                          >
                            <p className="mb-4 text-sm text-slate-600">
                              Saldo saat ini <strong className="text-emerald-800">{formatRupiah(m.balance)}</strong>
                            </p>
                            <ActionForm action={withdrawBalance} submitLabel="Konfirmasi Penarikan" buttonClassName="w-full">
                              <input type="hidden" name="id" value={m.id} />
                              <Field label="Jumlah (Rp)">
                                <input name="amount" inputMode="numeric" required placeholder="contoh: 50000" className={inputClass} />
                              </Field>
                              <Field label="Tanggal">
                                <input name="date" type="date" required defaultValue={todayKey()} max={todayKey()} className={inputClass} />
                              </Field>
                              <Field label="Catatan (opsional)">
                                <input name="note" maxLength={200} className={inputClass} />
                              </Field>
                            </ActionForm>
                          </Modal>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-emerald-100 px-6 py-4 text-sm text-slate-500">
            <span>
              {total} nasabah • halaman {Math.min(page, pages)} dari {pages}
            </span>
            <div className="flex gap-2">
              {page > 1 && (
                <Link href={pageHref(page - 1)} className={btnSoft}>
                  Sebelumnya
                </Link>
              )}
              {page < pages && (
                <Link href={pageHref(page + 1)} className={btnSoft}>
                  Berikutnya
                </Link>
              )}
            </div>
          </div>
        </Card>
      </div>
    </Shell>
  );
}
