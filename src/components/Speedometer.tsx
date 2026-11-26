"use client";

/** Port of SpeedometerView: 180° dial, 0–180 km/h, coloured zones, red needle. */
const MAX = 180;
const ZONES: { from: number; to: number; color: string }[] = [
  { from: 0, to: 30, color: "#4b5a66" },
  { from: 30, to: 90, color: "#3fb950" },
  { from: 90, to: 140, color: "#f5b83d" },
  { from: 140, to: 180, color: "#e5484d" },
];
const CX = 100;
const CY = 100;
const R = 78;

function point(v: number, r = R) {
  const a = Math.PI - (Math.min(MAX, Math.max(0, v)) / MAX) * Math.PI;
  return { x: CX + r * Math.cos(a), y: CY - r * Math.sin(a) };
}

function arc(from: number, to: number) {
  const a = point(from);
  const b = point(to);
  return `M ${a.x} ${a.y} A ${R} ${R} 0 0 1 ${b.x} ${b.y}`;
}

export function Speedometer({ value, label }: { value: number; label: string }) {
  const tip = point(value, R - 14);
  return (
    <svg viewBox="0 0 200 112" className="w-full max-w-[240px]" role="img" aria-label={label}>
      {ZONES.map((z) => (
        <path key={z.from} d={arc(z.from, z.to)} stroke={z.color} strokeWidth={12} fill="none" />
      ))}
      {[0, 30, 60, 90, 120, 150, 180].map((v) => {
        const a = point(v, R - 12);
        const b = point(v, R - 20);
        const l = point(v, R - 32);
        return (
          <g key={v}>
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#8c9ca8" strokeWidth={1.5} />
            <text x={l.x} y={l.y + 3} textAnchor="middle" fontSize={9} fill="#8c9ca8">
              {v}
            </text>
          </g>
        );
      })}
      <line
        x1={CX}
        y1={CY}
        x2={tip.x}
        y2={tip.y}
        stroke="#e5484d"
        strokeWidth={3}
        strokeLinecap="round"
        style={{ transition: "all 200ms linear" }}
      />
      <circle cx={CX} cy={CY} r={6} fill="#e6edf1" />
    </svg>
  );
}
