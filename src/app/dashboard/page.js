import Link from "next/link";
import { Package, Wallet, Users } from "lucide-react";
import Shell from "@/components/layout/Shell";
import Card, { CardTitle } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import TrendChart from "@/components/ui/TrendChart";
import DonutChart from "@/components/ui/DonutChart";
import { th, td } from "@/components/ui/styles";
import { getDashboardData } from "@/services/dashboard";
import { formatNumber, formatRupiah, formatRupiahShort, formatDate } from "@/utils/format";

export const metadata = { title: "Ringkasan · SuMa" };

// Always read fresh data from the database (never prerender at build time).
export const dynamic = "force-dynamic";

function StatCard({ icon: Icon, tone, badge, label, value, unit }) {
  return (
    <Card className="p-6">
      <div className="flex items-start justify-between">
        <span className={`grid size-12 place-items-center rounded-xl ${tone}`}>
          <Icon size={22} aria-hidden="true" />
        </span>
        {badge && <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">{badge}</span>}
      </div>
      <p className="mt-4 text-sm font-semibold text-slate-500">{label}</p>
      <p className="mt-1 text-3xl font-extrabold text-emerald-950">
        {value}
        {unit && <span className="ml-1.5 text-lg font-semibold text-slate-500">{unit}</span>}
      </p>
    </Card>
  );
}

export default async function DashboardPage() {
  const d = await getDashboardData();
  const categoryTotal = d.categories.reduce((sum, c) => sum + c.value, 0);

  return (
    <Shell title="Ringkasan">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="grid gap-6 md:grid-cols-3">
          <StatCard
            icon={Package}
            tone="bg-emerald-50 text-emerald-600"
            badge={d.kgChange === null ? null : `${d.kgChange >= 0 ? "+" : ""}${d.kgChange}% minggu ini`}
            label="Total Sampah Terkumpul"
            value={formatNumber(d.totalKg)}
            unit="kg"
          />
          <StatCard
            icon={Wallet}
            tone="bg-amber-50 text-amber-600"
            badge={d.weekDeposit > 0 ? `+${formatRupiahShort(d.weekDeposit)} minggu ini` : null}
            label="Total Saldo Nasabah"
            value={formatRupiahShort(d.totalBalance)}
          />
          <StatCard
            icon={Users}
            tone="bg-slate-100 text-slate-600"
            badge={d.newMembers > 0 ? `+${d.newMembers} bulan ini` : null}
            label="Nasabah Aktif"
            value={formatNumber(d.activeMembers, 0)}
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="p-6 lg:col-span-2">
            <CardTitle
              title="Tren Mingguan"
              sub="Sampah terkumpul dalam kg (tidak termasuk galon yang dihitung per biji)"
              right={<span className="shrink-0 rounded-lg border border-emerald-100 px-3 py-1.5 text-xs font-semibold text-slate-600">7 Hari Terakhir</span>}
            />
            <TrendChart data={d.trend} />
          </Card>

          <Card className="p-6">
            <CardTitle title="Komposisi Setoran" sub="Berdasarkan nilai rupiah" />
            <DonutChart segments={d.categories} />
            {categoryTotal === 0 ? (
              <p className="mt-4 text-center text-sm text-slate-500">Belum ada setoran.</p>
            ) : (
              <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-slate-600">
                {d.categories.map((c) => (
                  <li key={c.label} className="flex items-center gap-2">
                    <span className="size-2.5 shrink-0 rounded-full" style={{ background: c.color }} aria-hidden="true" />
                    <span className="truncate" title={c.label}>
                      {c.label}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <Card className="overflow-hidden">
          <div className="flex items-center justify-between p-6 pb-4">
            <CardTitle title="Transaksi Terbaru" />
            <Link href="/transaksi" className="text-sm font-semibold text-emerald-700 hover:underline">
              Lihat semua
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[32rem]">
              <thead className="bg-emerald-50/50">
                <tr>
                  <th className={th}>Tanggal</th>
                  <th className={th}>Nasabah</th>
                  <th className={th}>Jenis</th>
                  <th className={`${th} text-right`}>Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-50">
                {d.recent.length === 0 && (
                  <tr>
                    <td colSpan={4} className={`${td} text-center text-slate-500`}>
                      Belum ada transaksi. Catat setoran pertama di menu Transaksi.
                    </td>
                  </tr>
                )}
                {d.recent.map((t) => (
                  <tr key={t.id}>
                    <td className={td}>{formatDate(t.date)}</td>
                    <td className={`${td} font-semibold text-emerald-950`}>{t.member.name}</td>
                    <td className={td}>
                      <Badge tone={t.type === "DEPOSIT" ? "green" : "amber"}>{t.type === "DEPOSIT" ? "Setor" : "Tarik"}</Badge>
                    </td>
                    <td className={`${td} text-right font-semibold`}>{formatRupiah(t.total)}</td>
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
