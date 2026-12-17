export function HealthRing({
  label,
  value,
  max,
  unit,
}: {
  label: string;
  value: number;
  max: number;
  unit: string;
}) {
  const pct = Math.max(0, Math.min(1, max === 0 ? 0 : value / max));
  const radius = 28;
  const circ = 2 * Math.PI * radius;
  return (
    <div className="flex flex-col items-center gap-1">
      <svg viewBox="0 0 72 72" className="size-20">
        <circle cx="36" cy="36" r={radius} fill="none" stroke="var(--surface-2)" strokeWidth="6" />
        <circle
          cx="36"
          cy="36"
          r={radius}
          fill="none"
          stroke="var(--gold)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={`${circ * pct} ${circ}`}
          transform="rotate(-90 36 36)"
        />
        <text x="36" y="40" textAnchor="middle" fill="var(--text)" fontSize="12">
          {Math.round(value)}
        </text>
      </svg>
      <p className="text-sm">{label}</p>
      <p className="text-xs text-dim">
        {unit} / {max}
      </p>
    </div>
  );
}
