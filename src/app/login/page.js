import { Recycle } from "lucide-react";
import ActionForm from "@/components/ui/ActionForm";
import { Field, inputClass } from "@/components/ui/styles";
import { login } from "./actions";

export const metadata = { title: "Masuk · SuMa" };

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <div className="w-full max-w-sm rounded-2xl border border-emerald-100 bg-white p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-emerald-600 text-white">
            <Recycle size={22} aria-hidden="true" />
          </span>
          <div>
            <p className="text-lg font-bold leading-tight text-emerald-800">SuMa</p>
            <p className="text-xs text-slate-500">Sukomulyo Mandiri</p>
          </div>
        </div>
        <h1 className="text-xl font-bold text-emerald-950">Masuk ke dashboard</h1>
        <p className="mb-6 mt-1 text-sm text-slate-500">Khusus admin bank sampah.</p>

        <ActionForm action={login} submitLabel="Masuk" pendingLabel="Memeriksa..." buttonClassName="w-full">
          <Field label="Email">
            <input name="email" type="email" required autoComplete="username" className={inputClass} />
          </Field>
          <Field label="Kata sandi">
            <input name="password" type="password" required autoComplete="current-password" className={inputClass} />
          </Field>
        </ActionForm>
      </div>
    </main>
  );
}
