import Shell from "@/components/layout/Shell";
import Card, { CardTitle } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import { Field, inputClass, btnPrimary, btnSoft, th, td } from "@/components/ui/styles";
import { getReport, itemsSummary } from "@/services/report";
import { formatNumber, formatRupiah, formatDate, isDateKey, todayKey } from "@/utils/format";

export const metadata = { title: "Laporan · SuMa" };

// Always read fresh data from the database (never prerender at build time).
export const dynamic = "force-dynamic";

const SHOW_LIMIT = 200;

export default async function ReportPage({ searchParams }) {
  const sp = await searchParams;
  const today = todayKey();
  const from = isDateKey(sp.dari) ? sp.dari : `${today.slice(0, 7)}-01`;
  const to = isDateKey(sp.sampai) && sp.sampai >= from ? sp.sampai : today >= from ? today : from;

  const report = await getReport(from, to);
  const shown = report.transactions.slice(0, SHOW_LIMIT);

  return (
    <Shell title="Laporan">
      <div className="mx-auto max-w-7xl space-y-6">
        <Card className="p-4">
          <form className="flex flex-wrap items-end gap-4">
            <Field label="Dari tanggal">
              <input name="dari" type="date" defaultValue={from} max={today} required className={inputClass} />
            </Field>
            <Field label="Sampai tanggal">
              <input name="sampai" type="date" defaultValue={to} max={today} required className={inputClass} />
            </Field>
            <button type="submit" className={btnSoft}>
              Terapkan
            </button>
            <a href={`/laporan/excel?dari=${from}&sampai=${to}`} className={`${btnPrimary} sm:ml-auto`}>
              Unduh Excel
            </a>
          </form>
        </Card>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Total setoran", formatRupiah(report.depositTotal)],
            ["Sampah terkumpul", `${formatNumber(report.totalKg)} kg`],
            ["Jumlah setoran", formatNumber(report.depositCount, 0)],
            ["Total penarikan", formatRupiah(report.withdrawalTotal)],
          ].map(([label, value]) => (
            <Card key={label} className="p-5">
              <p className="text-sm font-semibold text-slate-500">{label}</p>
              <p className="mt-1 text-2xl font-extrabold text-emerald-950">{value}</p>
            </Card>
          ))}
        </div>

        <Card className="overflow-hidden">
          <div className="p-6 pb-0">
            <CardTitle title="Rekap per Jenis Sampah" sub={`${formatDate(new Date(`${from}T12:00:00+07:00`))} – ${formatDate(new Date(`${to}T12:00:00+07:00`))}`} />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[28rem]">
              <thead className="bg-emerald-50/50">
                <tr>
                  <th className={th}>Jenis</th>
                  <th className={`${th} text-right`}>Jumlah</th>
                  <th className={`${th} text-right`}>Nilai</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-50">
                {report.perType.length === 0 && (
                  <tr>
                    <td colSpan={3} className={`${td} text-center text-slate-500`}>
                      Tidak ada setoran pada periode ini.
                    </td>
                  </tr>
                )}
                {report.perType.map((r) => (
                  <tr key={r.name}>
                    <td className={`${td} font-semibold text-emerald-950`}>{r.name}</td>
                    <td className={`${td} text-right`}>
                      {formatNumber(r.quantity)} {r.unit}
                    </td>
                    <td className={`${td} text-right font-semibold`}>{formatRupiah(r.value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="p-6 pb-0">
            <CardTitle
              title="Rincian Transaksi"
              sub={report.transactions.length > SHOW_LIMIT ? `Menampilkan ${SHOW_LIMIT} dari ${report.transactions.length} transaksi. File Excel memuat semuanya.` : `${report.transactions.length} transaksi`}
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem]">
              <thead className="bg-emerald-50/50">
                <tr>
                  <th className={th}>Tanggal</th>
                  <th className={th}>Nasabah</th>
                  <th className={th}>Jenis</th>
                  <th className={th}>Rincian</th>
                  <th className={`${th} text-right`}>Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-50">
                {shown.length === 0 && (
                  <tr>
                    <td colSpan={5} className={`${td} text-center text-slate-500`}>
                      Tidak ada transaksi pada periode ini.
                    </td>
                  </tr>
                )}
                {shown.map((t) => (
                  <tr key={t.id}>
                    <td className={`${td} whitespace-nowrap`}>{formatDate(t.date)}</td>
                    <td className={`${td} font-semibold text-emerald-950`}>{t.member.name}</td>
                    <td className={td}>
                      <Badge tone={t.type === "DEPOSIT" ? "green" : "amber"}>{t.type === "DEPOSIT" ? "Setor" : "Tarik"}</Badge>
                    </td>
                    <td className={`${td} max-w-xs text-slate-600`}>{itemsSummary(t)}</td>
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
