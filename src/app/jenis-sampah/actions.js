"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { hasSession, SESSION_ERROR } from "@/lib/guard";

// Creates a waste type, or updates it when a hidden "id" field is present.
export async function saveWasteType(prevState, formData) {
  if (!(await hasSession())) return SESSION_ERROR;

  const idRaw = formData.get("id");
  const name = String(formData.get("name") ?? "").trim();
  const pricePerUnit = Number(String(formData.get("price") ?? "").replace(/\D/g, ""));
  const unit = formData.get("unit") === "bj" ? "bj" : "kg";

  if (name.length < 2 || name.length > 80) return { error: "Nama harus 2-80 karakter." };
  if (!Number.isInteger(pricePerUnit) || pricePerUnit < 1 || pricePerUnit > 10_000_000) return { error: "Isi harga dengan angka yang benar." };

  try {
    if (idRaw) {
      await prisma.wasteType.update({ where: { id: Number(idRaw) }, data: { name, pricePerUnit, unit } });
    } else {
      await prisma.wasteType.create({ data: { name, pricePerUnit, unit } });
    }
  } catch (error) {
    if (error?.code === "P2002") return { error: "Nama jenis sampah ini sudah ada." };
    console.error(error);
    return { error: "Terjadi kesalahan saat menyimpan. Coba lagi." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

// Waste types used in past transactions can't be deleted, so they are switched off instead.
export async function toggleWasteType(formData) {
  if (!(await hasSession())) return;
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;

  const type = await prisma.wasteType.findUnique({ where: { id } });
  if (!type) return;
  await prisma.wasteType.update({ where: { id }, data: { active: !type.active } });
  revalidatePath("/", "layout");
}
