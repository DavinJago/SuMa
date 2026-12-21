import ExcelJS from "exceljs";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getReport, itemsSummary } from "@/services/report";
import { formatDate, isDateKey, todayKey } from "@/utils/format";

export const runtime = "nodejs";

const HEADER_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FFD1FAE5" } };

function styleHeader(row) {
  row.font = { bold: true };
  row.fill = HEADER_FILL;
}

export async function GET(request) {
  const session = await auth();
  if (!session?.user) return new Response("Unauthorized", { status: 401 });

  const params = new URL(request.url).searchParams;
  const today = todayKey();
  const from = isDateKey(params.get("dari")) ? params.get("dari") : `${today.slice(0, 7)}-01`;
  const requestedTo = params.get("sampai");
  const to = isDateKey(requestedTo) && requestedTo >= from ? requestedTo : today >= from ? today : from;

  const [report, members] = await Promise.all([
    getReport(from, to),
    prisma.member.findMany({ orderBy: { code: "asc" }, select: { code: true, name: true, phone: true, balance: true } }),
  ]);

  const book = new ExcelJS.Workbook();
  book.creator = "EcoWaste";

  // Sheet 1: summary per waste type
  const summary = book.addWorksheet("Ringkasan");
  summary.addRow(["Laporan Bank Sampah"]).font = { bold: true, size: 14 };
  summary.addRow([`Periode: ${formatDate(new Date(`${from}T12:00:00+07:00`))} - ${formatDate(new Date(`${to}T12:00:00+07:00`))}`]);
  summary.addRow([]);
  styleHeader(summary.addRow(["Jenis Sampah", "Satuan", "Jumlah", "Nilai (Rp)"]));
  for (const r of report.perType) summary.addRow([r.name, r.unit, r.quantity, r.value]);
  summary.addRow([]);
  summary.addRow(["Total setoran", "", "", report.depositTotal]).font = { bold: true };
  summary.addRow(["Total penarikan", "", "", report.withdrawalTotal]).font = { bold: true };
  summary.columns = [{ width: 36 }, { width: 10 }, { width: 14 }, { width: 18 }];
  summary.getColumn(3).numFmt = "#,##0.##";
  summary.getColumn(4).numFmt = "#,##0";

  // Sheet 2: every transaction
  const detail = book.addWorksheet("Transaksi");
  detail.columns = [
    { header: "Tanggal", key: "date", width: 14 },
    { header: "Kode Nasabah", key: "code", width: 14 },
    { header: "Nama Nasabah", key: "name", width: 26 },
    { header: "Jenis", key: "type", width: 10 },
    { header: "Rincian", key: "detail", width: 60 },
    { header: "Total (Rp)", key: "total", width: 16, style: { numFmt: "#,##0" } },
  ];
  styleHeader(detail.getRow(1));
  for (const t of report.transactions) {
    detail.addRow({
      date: formatDate(t.date),
      code: t.member.code,
      name: t.member.name,
      type: t.type === "DEPOSIT" ? "Setor" : "Tarik",
      detail: itemsSummary(t),
      total: t.total,
    });
  }

  // Sheet 3: balances today
  const balances = book.addWorksheet("Saldo Nasabah");
  balances.columns = [
    { header: "Kode", key: "code", width: 14 },
    { header: "Nama", key: "name", width: 26 },
    { header: "No. WhatsApp", key: "phone", width: 18 },
    { header: "Saldo (Rp)", key: "balance", width: 16, style: { numFmt: "#,##0" } },
  ];
  styleHeader(balances.getRow(1));
  members.forEach((m) => balances.addRow(m));

  const buffer = await book.xlsx.writeBuffer();
  return new Response(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="laporan-bank-sampah_${from}_${to}.xlsx"`,
    },
  });
}
