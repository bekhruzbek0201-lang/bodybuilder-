import { cn } from "@/lib/cn";

export function YearBlock({
  ageLabel,
  title,
  current,
  selected,
  onSelect,
}: {
  ageLabel: string;
  title: string;
  current: boolean;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "flex min-h-16 w-full items-center gap-3 rounded-card border px-3 text-left transition duration-200",
        current || selected ? "border-gold bg-surface shadow-gold" : "border-line bg-surface",
      )}
    >
      <span className="w-16 font-serif text-2xl text-gold">{ageLabel}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate">{title}</span>
        {current && <span className="text-xs text-gold-soft">Shu yil</span>}
      </span>
    </button>
  );
}
