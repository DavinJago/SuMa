import Shell from "@/components/layout/Shell";
import Card, { CardTitle } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import WaBadge from "@/components/ui/WaBadge";
import ActionForm from "@/components/ui/ActionForm";
import { Field, inputClass, th, td } from "@/components/ui/styles";
import { prisma } from "@/lib/prisma";
import { whatsappStatus } from "@/lib/whatsapp";
import { formatDate } from "@/utils/format";
import { sendTestMessage } from "./actions";

export const metadata = { title: "Pengaturan · SuMa" };

// Always read fresh data from the database (never prerender at build time).
export const dynamic = "force-dynamic";

const CHECKS = [
  ["WHATSAPP_ACCESS_TOKEN", "accessToken", "Token akses"],
  ["WHATSAPP_PHONE_NUMBER_ID", "phoneNumberId", "ID nomor telepon"],
  ["WHATSAPP_VERIFY_TOKEN", "verifyToken", "Token verifikasi webhook"],
  ["WHATSAPP_APP_SECRET", "appSecret", "App Secret (tanda tangan webhook)"],
  ["WHATSAPP_TEMPLATE_NAME", "template", "Nama template pesan (opsional saat uji coba)"],
];

export default async function SettingsPage() {
  const status = whatsappStatus();
  const baseUrl = (process.env.APP_URL || "https://DOMAIN-ANDA").replace(/\/$/, "");
  const messages = await prisma.whatsappMessage.findMany({
    orderBy: { id: "desc" },
    take: 10,
    include: { member: { select: { name: true } } },
  });

  return (
    <Shell title="Pengaturan">
      <div className="mx-auto max-w-4xl space-y-6">
        <Card className="p-6">
          <CardTitle title="Koneksi WhatsApp" sub="Nilai rahasia diisi di file .env di komputer Anda, bukan di halaman ini." />
          <ul className="divide-y divide-emerald-50">
            {CHECKS.map(([env, key, label]) => (
              <li key={env} className="flex items-center justify-between gap-3 py-3 text-sm">
                <div>
                  <p className="font-semibold text-emerald-950">{label}</p>
                  <p className="font-mono text-xs text-slate-500">{env}</p>
                </div>
                <Badge tone={status[key] ? "green" : key === "template" ? "slate" : "amber"}>{status[key] ? "Terisi" : "Belum diisi"}</Badge>
              </li>
            ))}
          </ul>
          <div className="mt-4 rounded-xl bg-emerald-50/60 p-4 text-sm text-slate-600">
            <p className="font-semibold text-emerald-950">Alamat webhook untuk Meta</p>
            <p className="mt-1 break-all font-mono text-xs text-emerald-800">{baseUrl}/api/whatsapp/webhook</p>
            <p className="mt-2 text-xs">Tempel di Meta App Dashboard → WhatsApp → Configuration. Langkah lengkap ada di PANDUAN.md.</p>
          </div>
        </Card>

        <Card className="p-6">
          <CardTitle title="Kirim Pesan Tes" sub="Pastikan token dan ID nomor sudah benar sebelum dipakai untuk nasabah." />
          <div className="max-w-sm">
            <ActionForm action={sendTestMessage} submitLabel="Kirim Pesan Tes" pendingLabel="Mengirim...">
              <Field label="Nomor WhatsApp tujuan" hint="Saat uji coba, nomor harus sudah didaftarkan sebagai penerima di Meta.">
                <input name="phone" type="tel" required placeholder="081234567890" className={inputClass} />
              </Field>
            </ActionForm>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="p-6 pb-0">
            <CardTitle title="Riwayat Notifikasi WhatsApp" sub="10 pesan terakhir. Status diperbarui otomatis lewat webhook." />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[30rem]">
              <thead className="bg-emerald-50/50">
                <tr>
                  <th className={th}>Waktu</th>
                  <th className={th}>Nasabah</th>
                  <th className={th}>Status</th>
                  <th className={th}>Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-50">
                {messages.length === 0 && (
                  <tr>
                    <td colSpan={4} className={`${td} text-center text-slate-500`}>
                      Belum ada notifikasi terkirim.
                    </td>
                  </tr>
                )}
                {messages.map((m) => (
                  <tr key={m.id}>
                    <td className={`${td} whitespace-nowrap`}>{formatDate(m.createdAt)}</td>
                    <td className={`${td} font-semibold text-emerald-950`}>{m.member.name}</td>
                    <td className={td}>
                      <WaBadge message={m} />
                    </td>
                    <td className={`${td} max-w-xs text-xs text-slate-500`}>{m.error ?? "-"}</td>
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
