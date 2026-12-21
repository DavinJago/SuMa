"use server";

import { revalidatePath } from "next/cache";
import { hasSession, SESSION_ERROR } from "@/lib/guard";
import { createDeposit, InputError, whatsappNote } from "@/services/transactions";
import { isDateKey, dateFromKey, formatRupiah } from "@/utils/format";

export async function createDepositAction(prevState, formData) {
  if (!(await hasSession())) return SESSION_ERROR;

  let payload;
  try {
    payload = JSON.parse(String(formData.get("payload") ?? ""));
  } catch {
    return { error: "Data setoran tidak valid." };
  }

  const memberId = Number(payload.memberId);
  const items = Array.isArray(payload.items)
    ? payload.items.map((i) => ({ wasteTypeId: Number(i.wasteTypeId), quantity: Number(i.quantity) }))
    : [];

  if (!Number.isInteger(memberId) || memberId < 1) return { error: "Pilih nasabah terlebih dahulu." };
  if (items.length === 0 || items.length > 30 || items.some((i) => !Number.isInteger(i.wasteTypeId) || !Number.isFinite(i.quantity))) {
    return { error: "Tambahkan minimal satu jenis sampah." };
  }
  if (!isDateKey(payload.date)) return { error: "Tanggal tidak valid." };

  try {
    const result = await createDeposit({ memberId, date: dateFromKey(payload.date), items });
    revalidatePath("/", "layout");
    return {
      ok: true,
      message: `Setoran ${formatRupiah(result.total)} untuk ${result.member.name} tercatat. Saldo sekarang ${formatRupiah(result.balance)}.${whatsappNote(result.wa)}`,
    };
  } catch (error) {
    if (error instanceof InputError) return { error: error.message };
    console.error(error);
    return { error: "Terjadi kesalahan saat menyimpan. Coba lagi." };
  }
}
