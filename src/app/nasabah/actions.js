"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { hasSession, SESSION_ERROR } from "@/lib/guard";
import { normalizePhone } from "@/lib/whatsapp";
import { createWithdrawal, InputError, whatsappNote } from "@/services/transactions";
import { dateFromKey, formatRupiah, isDateKey, todayKey } from "@/utils/format";

function readMemberFields(formData) {
  const name = String(formData.get("name") ?? "").trim();
  const phone = normalizePhone(formData.get("phone"));
  const address = String(formData.get("address") ?? "").trim();

  if (name.length < 2 || name.length > 100) return { error: "Nama harus 2-100 karakter." };
  if (!/^\d{9,15}$/.test(phone)) return { error: "Nomor WhatsApp tidak valid. Contoh: 081234567890." };
  if (address.length > 255) return { error: "Alamat maksimal 255 karakter." };
  return { data: { name, phone, address: address || null } };
}

function saveError(error) {
  if (error?.code === "P2002") return { error: "Nomor WhatsApp ini sudah terdaftar pada nasabah lain." };
  console.error(error);
  return { error: "Terjadi kesalahan saat menyimpan. Coba lagi." };
}

export async function createMember(prevState, formData) {
  if (!(await hasSession())) return SESSION_ERROR;
  const { data, error } = readMemberFields(formData);
  if (error) return { error };

  try {
    await prisma.$transaction(async (tx) => {
      const member = await tx.member.create({ data: { ...data, code: `TMP-${Date.now()}` } });
      await tx.member.update({ where: { id: member.id }, data: { code: `NSB-${String(member.id).padStart(4, "0")}` } });
    });
  } catch (e) {
    return saveError(e);
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateMember(prevState, formData) {
  if (!(await hasSession())) return SESSION_ERROR;
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return { error: "Nasabah tidak valid." };
  const { data, error } = readMemberFields(formData);
  if (error) return { error };

  try {
    await prisma.member.update({ where: { id }, data: { ...data, active: formData.get("active") === "1" } });
  } catch (e) {
    return saveError(e);
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function withdrawBalance(prevState, formData) {
  if (!(await hasSession())) return SESSION_ERROR;

  const memberId = Number(formData.get("id"));
  const amount = Number(String(formData.get("amount") ?? "").replace(/\D/g, ""));
  const note = String(formData.get("note") ?? "").trim().slice(0, 200);
  const dateInput = String(formData.get("date") ?? todayKey());

  if (!Number.isInteger(memberId)) return { error: "Nasabah tidak valid." };
  if (!Number.isInteger(amount) || amount < 1 || amount > 1_000_000_000) return { error: "Isi jumlah penarikan dengan angka yang benar." };
  if (!isDateKey(dateInput)) return { error: "Tanggal tidak valid." };

  try {
    const result = await createWithdrawal({ memberId, amount, date: dateFromKey(dateInput), note });
    revalidatePath("/", "layout");
    return { ok: true, message: `Penarikan ${formatRupiah(amount)} berhasil. Saldo ${result.member.name}: ${formatRupiah(result.balance)}.${whatsappNote(result.wa)}` };
  } catch (e) {
    if (e instanceof InputError) return { error: e.message };
    console.error(e);
    return { error: "Terjadi kesalahan saat menyimpan. Coba lagi." };
  }
}
