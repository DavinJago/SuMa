import Shell from "@/components/layout/Shell";
import Card, { CardTitle } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import WaBadge from "@/components/ui/WaBadge";
import { th, td } from "@/components/ui/styles";
import { prisma } from "@/lib/prisma";
import { itemsSummary } from "@/services/report";
import { formatRupiah, formatDate, todayKey } from "@/utils/format";
import DepositForm from "./DepositForm";
import { createDepositAction } from "./actions";

export const metadata = { title: "Transaksi · SuMa" };

// Always read fresh data from the database (never prerender at build time).
export const dynamic = "force-dynamic";

export default async function TransactionsPage() {
  const [members, wasteTypes, history] = await Promise.all([
    prisma.member.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: { id: true, code: true, name: true, phone: true, balance: true },
    }),
    prisma.wasteType.findMany({
      where: { active: true },
      orderBy: { id: "asc" },
      select: { id: true, name: true, unit: true, pricePerUnit: true },
    }),
    prisma.transaction.findMany({
      orderBy: [{ date: "desc" }, { id: "desc" }],
      take: 20,
      include: {
        member: { select: { name: true, code: true } },
        items: { include: { wasteType: { select: { name: true, unit: true } } } },
        messages: { orderBy: { id: "desc" }, take: 1 },
      },
    }),
  ]);

  return (
    <Shell title="Transaksi">
      <div className="mx-auto max-w-7xl space-y-6">
        {wasteTypes.length === 0 || members.length === 0 ? (
          <Card className="p-6 text-sm text-slate-600">
            {members.length === 0
              ? "Belum ada nasabah aktif. Tambahkan nasabah di menu Nasabah sebelum mencatat setoran."
              : "Belum ada jenis sampah aktif. Tambahkan di menu Jenis Sampah."}
          </Card>
        ) : (
          <DepositForm members={members} wasteTypes={wasteTypes} today={todayKey()} action={createDepositAction} />
        )}

        <Card className="overflow-hidden">
          <div className="p-6 pb-0">
            <CardTitle title="Riwayat Transaksi" sub="20 transaksi terakhir" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[44rem]">
              <thead className="bg-emerald-50/50">
                <tr>
                  <th className={th}>Tanggal</th>
                  <th className={th}>Nasabah</th>
                  <th className={th}>Jenis</th>
                  <th className={th}>Rincian</th>
                  <th className={`${th} text-right`}>Total</th>
                  <th className={th}>WhatsApp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-50">
                {history.length === 0 && (
                  <tr>
                    <td colSpan={6} className={`${td} text-center text-slate-500`}>
                      Belum ada transaksi.
                    </td>
                  </tr>
                )}
                {history.map((t) => (
                  <tr key={t.id}>
                    <td className={`${td} whitespace-nowrap`}>{formatDate(t.date)}</td>
                    <td className={td}>
                      <p className="font-semibold text-emerald-950">{t.member.name}</p>
                      <p className="text-xs text-slate-500">{t.member.code}</p>
                    </td>
                    <td className={td}>
                      <Badge tone={t.type === "DEPOSIT" ? "green" : "amber"}>{t.type === "DEPOSIT" ? "Setor" : "Tarik"}</Badge>
                    </td>
                    <td className={`${td} max-w-xs text-slate-600`}>{itemsSummary(t)}</td>
                    <td className={`${td} text-right font-semibold`}>{formatRupiah(t.total)}</td>
                    <td className={td}>
                      <WaBadge message={t.messages[0]} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </Shell>
  );
}
