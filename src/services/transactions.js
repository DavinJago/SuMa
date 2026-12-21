import { prisma } from "@/lib/prisma";
import { sendWhatsapp, isWhatsappConfigured } from "@/lib/whatsapp";
import { formatRupiah, formatNumber } from "@/utils/format";

// Errors with a message that is safe to show to the admin.
export class InputError extends Error {}

// Sends the WhatsApp notification and logs it. Never throws: the transaction is already saved.
async function notify({ member, transactionId, summary, balance }) {
  if (!isWhatsappConfigured()) return "skipped";

  const text = `Halo ${member.name},\nTransaksi bank sampah Anda tercatat:\n${summary}\n\nSaldo Anda sekarang ${formatRupiah(balance)}.\nTerima kasih.`;
  const result = await sendWhatsapp({ to: member.phone, text, params: [member.name, summary, formatRupiah(balance)] });

  await prisma.whatsappMessage.create({
    data: {
      memberId: member.id,
      transactionId,
      waMessageId: result.messageId ?? null,
      status: result.ok ? "accepted" : "failed",
      error: result.ok ? null : result.error,
    },
  });
  return result.ok ? "accepted" : "failed";
}

export function whatsappNote(status) {
  if (status === "accepted") return " Notifikasi WhatsApp sedang dikirim.";
  if (status === "failed") return " Notifikasi WhatsApp gagal dikirim, cek riwayat di halaman Pengaturan.";
  return "";
}

export async function createDeposit({ memberId, date, items }) {
  const member = await prisma.member.findUnique({ where: { id: memberId } });
  if (!member || !member.active) throw new InputError("Nasabah tidak ditemukan atau tidak aktif.");

  const ids = [...new Set(items.map((i) => i.wasteTypeId))];
  const types = await prisma.wasteType.findMany({ where: { id: { in: ids }, active: true } });
  if (types.length !== ids.length) throw new InputError("Ada jenis sampah yang tidak valid atau sudah nonaktif.");
  const typeById = new Map(types.map((t) => [t.id, t]));

  // Prices always come from the database, never from the browser.
  const lines = items.map((item) => {
    const type = typeById.get(item.wasteTypeId);
    const quantity = Math.round(item.quantity * 100) / 100;
    if (!(quantity > 0) || quantity > 100000) throw new InputError(`Jumlah ${type.name} tidak valid.`);
    if (type.unit === "bj" && !Number.isInteger(quantity)) throw new InputError(`${type.name} dihitung per biji, isi bilangan bulat.`);
    return { type, quantity, unitPrice: type.pricePerUnit, subtotal: Math.round(quantity * type.pricePerUnit) };
  });
  const total = lines.reduce((sum, l) => sum + l.subtotal, 0);

  const { transaction, balance } = await prisma.$transaction(async (tx) => {
    const transaction = await tx.transaction.create({
      data: {
        type: "DEPOSIT",
        memberId,
        total,
        date,
        items: { create: lines.map((l) => ({ wasteTypeId: l.type.id, quantity: l.quantity, unitPrice: l.unitPrice, subtotal: l.subtotal })) },
      },
    });
    const updated = await tx.member.update({ where: { id: memberId }, data: { balance: { increment: total } } });
    return { transaction, balance: updated.balance };
  });

  const summary = `Setor ${lines.map((l) => `${l.type.name} ${formatNumber(l.quantity)} ${l.type.unit}`).join(", ")} (${formatRupiah(total)})`;
  const wa = await notify({ member, transactionId: transaction.id, summary, balance });
  return { member, total, balance, wa };
}

export async function createWithdrawal({ memberId, amount, date, note }) {
  const member = await prisma.member.findUnique({ where: { id: memberId } });
  if (!member) throw new InputError("Nasabah tidak ditemukan.");

  const { transaction, balance } = await prisma.$transaction(async (tx) => {
    // The balance check and the update happen in one statement, so two withdrawals can't overdraw.
    const { count } = await tx.member.updateMany({
      where: { id: memberId, balance: { gte: amount } },
      data: { balance: { decrement: amount } },
    });
    if (count === 0) throw new InputError(`Saldo tidak cukup. Saldo saat ini ${formatRupiah(member.balance)}.`);

    const transaction = await tx.transaction.create({
      data: { type: "WITHDRAWAL", memberId, total: amount, date, note: note || null },
    });
    const updated = await tx.member.findUnique({ where: { id: memberId } });
    return { transaction, balance: updated.balance };
  });

  const wa = await notify({ member, transactionId: transaction.id, summary: `Tarik saldo ${formatRupiah(amount)}`, balance });
  return { member, balance, wa };
}
