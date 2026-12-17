export function Sparkline({ values }: { values: number[] }) {
  const width = 280;
  const height = 72;
  const max = Math.max(1, ...values);
  const step = values.length > 1 ? width / (values.length - 1) : width;
  const line = values
    .map((value, index) => {
      const x = index * step;
      const y = height - 8 - (value / max) * (height - 16);
      return `${index === 0 ? "M" : "L"} ${x} ${y}`;
    })
    .join(" ");
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-16 w-full" role="img" aria-label="Haftalik faollik">
      <path d={line || "M 0 60 L 280 60"} fill="none" stroke="var(--gold)" strokeWidth="2.5" />
    </svg>
  );
}
