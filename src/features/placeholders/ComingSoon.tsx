import type { LucideIcon } from "lucide-react";
import { Hourglass } from "lucide-react";
import { Header } from "@/components/layout/Header";

export function ComingSoon({
  title,
  description,
  icon: Icon = Hourglass,
}: {
  title: string;
  description: string;
  icon?: LucideIcon;
}) {
  return (
    <div>
      <Header title={title} back />
      <div className="px-4">
        <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-line px-6 py-16 text-center">
          <Icon className="size-8 text-gold" />
          <p className="font-serif text-3xl text-gold">{title}</p>
          <p className="max-w-xs text-sm text-dim">{description}</p>
          <p className="text-xs tracking-widest text-gold-soft uppercase">Keyingi bobda</p>
        </div>
      </div>
    </div>
  );
}
