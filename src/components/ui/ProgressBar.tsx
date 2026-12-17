export function ProgressBar({ value, label }: { value: number; label?: string }) {
  const width = Math.max(0, Math.min(100, value));
  return (
    <div>
      {label && (
        <div className="mb-1.5 flex items-center justify-between text-xs text-dim">
          <span>{label}</span>
          <span className="tabular-nums">{Math.round(width)}%</span>
        </div>
      )}
      <div
        className="h-1.5 overflow-hidden rounded-full bg-surface-2"
        role="progressbar"
        aria-valuenow={Math.round(width)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full bg-gold transition-all duration-300 ease-out"
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}
