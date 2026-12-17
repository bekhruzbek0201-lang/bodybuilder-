import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function EmptyState({
  icon: Icon,
  title,
  text,
  action,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-line px-5 py-10 text-center">
      <Icon className="size-8 text-gold" />
      <div>
        <p className="font-serif text-2xl text-text">{title}</p>
        <p className="mt-1 text-sm text-dim">{text}</p>
      </div>
      {action}
    </div>
  );
}
