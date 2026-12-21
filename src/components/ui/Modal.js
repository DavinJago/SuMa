"use client";

import { useRef } from "react";
import { X } from "lucide-react";

// A button that opens a native <dialog>. Click outside or press Esc to close.
export default function Modal({ trigger, triggerLabel, triggerClassName, disabled = false, title, children }) {
  const dialogRef = useRef(null);

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        aria-label={triggerLabel}
        onClick={() => dialogRef.current?.showModal()}
        className={triggerClassName}
      >
        {trigger}
      </button>
      <dialog
        ref={dialogRef}
        onClick={(e) => {
          if (e.target === dialogRef.current) dialogRef.current.close();
        }}
        className="m-auto max-h-[90vh] w-[min(92vw,28rem)] overflow-y-auto rounded-2xl p-0 shadow-xl backdrop:bg-emerald-950/30"
      >
        <div className="p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-emerald-950">{title}</h2>
            <button
              type="button"
              aria-label="Tutup"
              onClick={() => dialogRef.current?.close()}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X size={18} />
            </button>
          </div>
          {children}
        </div>
      </dialog>
    </>
  );
}
