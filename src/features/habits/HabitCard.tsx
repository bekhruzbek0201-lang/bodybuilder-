import { habitIcon } from "@/lib/life/icons";
import type { Habit } from "@/lib/life/types";
import { ProgressBar } from "@/components/ui/ProgressBar";

export function HabitCard({
  habit,
  streak,
  weekCount,
  onOpen,
}: {
  habit: Habit;
  streak: number;
  weekCount: number;
  onOpen: () => void;
}) {
  const Icon = habitIcon(habit.icon);
  const pct = Math.min(100, Math.round((weekCount / Math.max(1, habit.target)) * 100));
  return (
    <button
      type="button"
      onClick={onOpen}
      className="w-full rounded-card border border-line bg-surface p-4 text-left transition duration-200 hover:shadow-gold"
    >
      <div className="flex items-center gap-3">
        <span
          className="grid size-11 place-items-center rounded-btn"
          style={{ background: `${habit.color}22`, color: habit.color }}
        >
          <Icon className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base">{habit.name}</span>
          <span className="text-xs text-dim">{streak} kunlik seriya</span>
        </span>
        <span className="font-serif text-xl text-gold">
          {weekCount}/{habit.target}
        </span>
      </div>
      <div className="mt-3">
        <ProgressBar value={pct} />
      </div>
    </button>
  );
}
