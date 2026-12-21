import { prisma } from "@/lib/prisma";
import { startOfDay, endOfDay, formatNumber } from "@/utils/format";

export function itemsSummary(transaction) {
  if (transaction.type === "WITHDRAWAL") {
    return transaction.note ? `Tarik saldo - ${transaction.note}` : "Tarik saldo";
  }
  return transaction.items.map((i) => `${i.wasteType.name} ${formatNumber(i.quantity)} ${i.wasteType.unit}`).join(", ");
}

// Everything the report page and the Excel file need for a date range (both ends included).
export async function getReport(fromKey, toKey) {
  const transactions = await prisma.transaction.findMany({
    where: { date: { gte: startOfDay(fromKey), lte: endOfDay(toKey) } },
    orderBy: [{ date: "desc" }, { id: "desc" }],
    include: {
      member: { select: { name: true, code: true } },
      items: { include: { wasteType: { select: { name: true, unit: true } } } },
    },
  });

  const perType = new Map();
  let depositTotal = 0;
  let withdrawalTotal = 0;
  let depositCount = 0;
  let totalKg = 0;

  for (const t of transactions) {
    if (t.type === "WITHDRAWAL") {
      withdrawalTotal += t.total;
      continue;
    }
    depositTotal += t.total;
    depositCount += 1;
    for (const item of t.items) {
      const row = perType.get(item.wasteTypeId) ?? { name: item.wasteType.name, unit: item.wasteType.unit, quantity: 0, value: 0 };
      row.quantity += item.quantity;
      row.value += item.subtotal;
      perType.set(item.wasteTypeId, row);
      if (item.wasteType.unit === "kg") totalKg += item.quantity;
    }
  }

  return {
    transactions,
    perType: [...perType.values()].sort((a, b) => b.value - a.value),
    depositTotal,
    withdrawalTotal,
    depositCount,
    totalKg,
  };
}
