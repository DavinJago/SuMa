import { prisma } from "@/lib/prisma";
import { todayKey, addDaysKey, startOfDay, endOfDay, dateKey, dayLabel } from "@/utils/format";

const KG_ONLY = { wasteType: { unit: "kg" } };
const CATEGORY_COLORS = ["#059669", "#10b981", "#f59e0b", "#64748b"];

// Total kg collected since the 1st of this month (shown in the sidebar).
export async function getMonthKg() {
  const from = startOfDay(`${todayKey().slice(0, 7)}-01`);
  const result = await prisma.transactionItem.aggregate({
    _sum: { quantity: true },
    where: { ...KG_ONLY, transaction: { date: { gte: from } } },
  });
  return result._sum.quantity ?? 0;
}

export async function getDashboardData() {
  const today = todayKey();
  const weekStart = addDaysKey(today, -6);
  const prevWeekStart = addDaysKey(today, -13);
  const monthStart = startOfDay(`${today.slice(0, 7)}-01`);

  const [kgTotal, balanceTotal, activeMembers, newMembers, recentItems, weekDeposits, byType, recent] = await Promise.all([
    prisma.transactionItem.aggregate({ _sum: { quantity: true }, where: KG_ONLY }),
    prisma.member.aggregate({ _sum: { balance: true } }),
    prisma.member.count({ where: { active: true } }),
    prisma.member.count({ where: { createdAt: { gte: monthStart } } }),
    prisma.transactionItem.findMany({
      where: { ...KG_ONLY, transaction: { date: { gte: startOfDay(prevWeekStart), lte: endOfDay(today) } } },
      select: { quantity: true, transaction: { select: { date: true } } },
    }),
    prisma.transaction.aggregate({
      _sum: { total: true },
      where: { type: "DEPOSIT", date: { gte: startOfDay(weekStart), lte: endOfDay(today) } },
    }),
    prisma.transactionItem.groupBy({ by: ["wasteTypeId"], _sum: { subtotal: true }, orderBy: { _sum: { subtotal: "desc" } } }),
    prisma.transaction.findMany({
      orderBy: [{ date: "desc" }, { id: "desc" }],
      take: 6,
      include: { member: { select: { name: true, code: true } } },
    }),
  ]);

  // Weekly trend (kg per day) and change versus the previous 7 days
  const perDay = new Map();
  let thisWeek = 0;
  let lastWeek = 0;
  for (const row of recentItems) {
    const key = dateKey(row.transaction.date);
    if (key >= weekStart) {
      perDay.set(key, (perDay.get(key) ?? 0) + row.quantity);
      thisWeek += row.quantity;
    } else {
      lastWeek += row.quantity;
    }
  }
  const trend = Array.from({ length: 7 }, (_, i) => {
    const key = addDaysKey(weekStart, i);
    return { label: dayLabel(key), value: Math.round((perDay.get(key) ?? 0) * 100) / 100 };
  });
  const kgChange = lastWeek > 0 ? Math.round(((thisWeek - lastWeek) / lastWeek) * 100) : null;

  // Share of deposit value per waste type: top 4 + "Lainnya"
  const types = await prisma.wasteType.findMany({
    where: { id: { in: byType.map((b) => b.wasteTypeId) } },
    select: { id: true, name: true },
  });
  const nameOf = new Map(types.map((t) => [t.id, t.name]));
  const categories = byType.slice(0, 4).map((b, i) => ({
    label: nameOf.get(b.wasteTypeId) ?? "-",
    value: b._sum.subtotal ?? 0,
    color: CATEGORY_COLORS[i],
  }));
  const others = byType.slice(4).reduce((sum, b) => sum + (b._sum.subtotal ?? 0), 0);
  if (others > 0) categories.push({ label: "Lainnya", value: others, color: "#cbd5e1" });

  return {
    totalKg: kgTotal._sum.quantity ?? 0,
    kgChange,
    totalBalance: balanceTotal._sum.balance ?? 0,
    weekDeposit: weekDeposits._sum.total ?? 0,
    activeMembers,
    newMembers,
    trend,
    categories,
    recent,
  };
}
