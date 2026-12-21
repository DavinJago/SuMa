export default function Card({ className = "", children }) {
  return (
    <section className={`rounded-2xl border border-emerald-100 bg-white shadow-[0_1px_2px_rgba(6,78,59,0.05)] ${className}`}>
      {children}
    </section>
  );
}

export function CardTitle({ title, sub, right }) {
  return (
    <div className="mb-5 flex items-start justify-between gap-3">
      <div>
        <h2 className="text-base font-bold text-emerald-950">{title}</h2>
        {sub && <p className="mt-0.5 text-sm text-slate-500">{sub}</p>}
      </div>
      {right}
    </div>
  );
}
