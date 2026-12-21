"use server";

import { hasSession, SESSION_ERROR } from "@/lib/guard";
import { normalizePhone, sendWhatsapp } from "@/lib/whatsapp";

export async function sendTestMessage(prevState, formData) {
  if (!(await hasSession())) return SESSION_ERROR;

  const phone = normalizePhone(formData.get("phone"));
  if (!/^\d{9,15}$/.test(phone)) return { error: "Nomor tidak valid. Contoh: 081234567890." };

  const result = await sendWhatsapp({
    to: phone,
    text: "Halo! Ini pesan percobaan dari dashboard EcoWaste. Jika Anda menerima pesan ini, koneksi WhatsApp sudah berfungsi.",
    params: ["Admin", "Pesan percobaan dari dashboard", "Rp 0"],
  });

  if (!result.ok) return { error: result.error };
  return { ok: true, message: "Pesan diterima WhatsApp dan sedang dikirim. Cek ponsel penerima." };
}
