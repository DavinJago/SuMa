"use client";

import { useActionState, useEffect, useRef } from "react";
import { btnPrimary } from "./styles";

// A form that calls a server action, shows its error/success message and
// closes the dialog it is in after a successful save.
// The action must return { error } or { ok: true, message? }.
export default function ActionForm({ action, submitLabel, pendingLabel = "Menyimpan...", buttonClassName = "", children }) {
  const [state, formAction, pending] = useActionState(action, null);
  const formRef = useRef(null);

  useEffect(() => {
    if (state?.ok) formRef.current?.closest("dialog")?.close();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      {children}
      {state?.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state?.ok && state.message && (
        <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {state.message}
        </p>
      )}
      <button type="submit" disabled={pending} className={`${btnPrimary} ${buttonClassName}`}>
        {pending ? pendingLabel : submitLabel}
      </button>
    </form>
  );
}
