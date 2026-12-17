import type { LucideIcon } from "lucide-react";

export function InsightCards({
  items,
}: {
  items: { label: string; value: string; icon: LucideIcon }[];
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <article key={item.label} className="rounded-card border border-line bg-surface p-4">
            <Icon className="size-5 text-gold" />
            <p className="mt-3 font-serif text-3xl text-text">{item.value}</p>
            <p className="text-sm text-dim">{item.label}</p>
          </article>
        );
      })}
    </div>
  );
}
