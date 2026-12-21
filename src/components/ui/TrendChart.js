import { formatNumber } from "@/utils/format";

const W = 560;
const H = 250;
const PAD = { left: 44, right: 16, top: 16, bottom: 30 };
const TICKS = 5;

// 370 -> 500, 38 -> 50, 7 -> 10 ...
function niceMax(value) {
  if (value <= 0) return 10;
  const pow = 10 ** Math.floor(Math.log10(value));
  const n = value / pow;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * pow;
}

// Area chart drawn with plain SVG (no chart library needed). data = [{ label, value }]
export default function TrendChart({ data }) {
  const max = niceMax(Math.max(...data.map((d) => d.value)));
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const baseY = PAD.top + innerH;
  const points = data.map((d, i) => ({
    ...d,
    x: PAD.left + (i * innerW) / (data.length - 1),
    y: PAD.top + (1 - d.value / max) * innerH,
  }));

  let line = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const mid = (a.x + b.x) / 2;
    line += ` C ${mid} ${a.y}, ${mid} ${b.y}, ${b.x} ${b.y}`;
  }
  const area = `${line} L ${points.at(-1).x} ${baseY} L ${points[0].x} ${baseY} Z`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Grafik sampah terkumpul 7 hari terakhir dalam kilogram" className="h-auto w-full">
      <defs>
        <linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#10b981" stopOpacity="0.25" />
          <stop offset="1" stopColor="#10b981" stopOpacity="0" />
        </linearGradient>
      </defs>
      {Array.from({ length: TICKS + 1 }, (_, i) => {
        const y = PAD.top + (i * innerH) / TICKS;
        return (
          <g key={i}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y} y2={y} stroke="#e6f4ee" />
            <text x={PAD.left - 8} y={y + 4} textAnchor="end" fontSize="11" fill="#64748b">
              {formatNumber(max - (i * max) / TICKS, 1)}
            </text>
          </g>
        );
      })}
      <path d={area} fill="url(#trend-fill)" />
      <path d={line} fill="none" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" />
      {points.map((p) => (
        <g key={p.label + p.x}>
          <circle cx={p.x} cy={p.y} r="4" fill="#fff" stroke="#059669" strokeWidth="2">
            <title>{`${p.label}: ${formatNumber(p.value)} kg`}</title>
          </circle>
          <text x={p.x} y={H - 8} textAnchor="middle" fontSize="11" fill="#64748b">
            {p.label}
          </text>
        </g>
      ))}
    </svg>
  );
}
