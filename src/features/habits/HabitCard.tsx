import { habitIcon } from "@/lib/life/icons";
import type { Habit } from "@/lib/life/types";
import { ProgressBar } from "@/components/ui/ProgressBar";

export function HabitCard({
  habit,
  consistency,
  weekCount,
  onOpen,
}: {
  habit: Habit;
  consistency: number | null;
  weekCount: number;
  onOpen: () => void;
}) {
  const Icon = habitIcon(habit.icon);
  const goal = habit.days && habit.days.length > 0 ? habit.days.length : habit.target;
  const pct = Math.min(100, Math.round((weekCount / Math.max(1, goal)) * 100));
  const WEEK = ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"];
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
          <span className="text-xs text-dim">
            {habit.days && habit.days.length > 0 ? habit.days.map((day) => WEEK[day]).join(", ") : `Haftada ${habit.target} kun`}
            {consistency !== null && ` · 30 kun: ${consistency}%`}
          </span>
        </span>
        <span className="font-serif text-xl text-gold">
          {weekCount}/{goal}
        </span>
      </div>
      <div className="mt-3">
        <ProgressBar value={pct} />
      </div>
    </button>
  );
}
