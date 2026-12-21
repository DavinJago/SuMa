const R = 72;
const CIRCUMFERENCE = 2 * Math.PI * R;

// Donut chart drawn with plain SVG. segments = [{ label, value, color }]
export default function DonutChart({ segments }) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  let offset = 0;

  return (
    <svg viewBox="0 0 200 200" role="img" aria-label="Komposisi setoran per jenis sampah" className="mx-auto size-48">
      <circle cx="100" cy="100" r={R} fill="none" stroke="#e8f3ee" strokeWidth="24" />
      {total > 0 &&
        segments.map((s) => {
          const length = (s.value / total) * CIRCUMFERENCE;
          const circle = (
            <circle
              key={s.label}
              cx="100"
              cy="100"
              r={R}
              fill="none"
              stroke={s.color}
              strokeWidth="24"
              strokeDasharray={`${length} ${CIRCUMFERENCE - length}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 100 100)"
            >
              <title>{s.label}</title>
            </circle>
          );
          offset += length;
          return circle;
        })}
    </svg>
  );
}
