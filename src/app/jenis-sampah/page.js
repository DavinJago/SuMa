import { Pencil } from "lucide-react";
import Shell from "@/components/layout/Shell";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Modal from "@/components/ui/Modal";
import ActionForm from "@/components/ui/ActionForm";
import { Field, inputClass, btnPrimary, btnSoft, th, td } from "@/components/ui/styles";
import { prisma } from "@/lib/prisma";
import { formatRupiah } from "@/utils/format";
import { saveWasteType, toggleWasteType } from "./actions";

export const metadata = { title: "Jenis Sampah · SuMa" };

// Always read fresh data from the database (never prerender at build time).
export const dynamic = "force-dynamic";

function WasteTypeFields({ type }) {
  return (
    <>
      <Field label="Nama jenis sampah">
        <input name="name" required minLength={2} maxLength={80} defaultValue={type?.name} className={inputClass} />
      </Field>
      <Field label="Harga (Rp)" hint="Per satuan di bawah, tanpa titik atau koma. Contoh: 2500">
        <input name="price" inputMode="numeric" required defaultValue={type?.pricePerUnit} className={inputClass} />
      </Field>
      <Field label="Satuan">
        <select name="unit" defaultValue={type?.unit ?? "kg"} className={inputClass}>
          <option value="kg">per kg</option>
          <option value="bj">per biji (bj)</option>
        </select>
      </Field>
    </>
  );
}

export default async function WasteTypesPage() {
  const types = await prisma.wasteType.findMany({ orderBy: [{ active: "desc" }, { id: "asc" }] });

  return (
    <Shell title="Jenis Sampah">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">Daftar harga dipakai otomatis saat mencatat setoran. Mengubah harga tidak mengubah transaksi lama.</p>
          <Modal trigger="+ Tambah Jenis" title="Tambah Jenis Sampah" triggerClassName={btnPrimary}>
            <ActionForm action={saveWasteType} submitLabel="Simpan" buttonClassName="w-full">
              <WasteTypeFields />
            </ActionForm>
          </Modal>
        </div>

        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem]">
              <thead className="bg-emerald-50/50">
                <tr>
                  <th className={th}>Jenis</th>
                  <th className={th}>Harga</th>
                  <th className={th}>Status</th>
                  <th className={`${th} text-right`}>Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-50">
                {types.length === 0 && (
                  <tr>
                    <td colSpan={4} className={`${td} text-center text-slate-500`}>
                      Belum ada jenis sampah. Jalankan <code>npm run db:seed</code> atau klik “Tambah Jenis”.
                    </td>
                  </tr>
                )}
                {types.map((t) => (
                  <tr key={t.id} className={t.active ? "" : "bg-slate-50/60"}>
                    <td className={`${td} font-semibold text-emerald-950`}>{t.name}</td>
                    <td className={td}>
                      {formatRupiah(t.pricePerUnit)}/{t.unit}
                    </td>
                    <td className={td}>
                      <Badge tone={t.active ? "green" : "slate"}>{t.active ? "Aktif" : "Nonaktif"}</Badge>
                    </td>
                    <td className={td}>
                      <div className="flex items-center justify-end gap-2">
                        <Modal
                          trigger={<Pencil size={16} />}
                          triggerLabel={`Ubah ${t.name}`}
                          triggerClassName="rounded-lg p-2 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700"
                          title="Ubah Jenis Sampah"
                        >
                          <ActionForm action={saveWasteType} submitLabel="Simpan Perubahan" buttonClassName="w-full">
                            <input type="hidden" name="id" value={t.id} />
                            <WasteTypeFields type={t} />
                          </ActionForm>
                        </Modal>
                        <form action={toggleWasteType}>
                          <input type="hidden" name="id" value={t.id} />
                          <button type="submit" className={`${btnSoft} py-1.5 text-xs`}>
                            {t.active ? "Nonaktifkan" : "Aktifkan"}
                          </button>
                        </form>
                      </div>
                    </td>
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
