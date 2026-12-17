import { addDays, format, startOfWeek } from "date-fns";
import { todayISO } from "@/lib/life/date";
import type { HabitLog } from "@/lib/life/types";

export function HabitHeatmap({
  logs,
  onToggle,
}: {
  logs: HabitLog[];
  onToggle: (date: string) => void;
}) {
  const done = new Set(logs.filter((log) => log.value > 0).map((log) => log.date));
  const start = startOfWeek(new Date(), { weekStartsOn: 1 });
  const weeks = Array.from({ length: 12 }, (_, index) => {
    const weekStart = addDays(start, (index - 11) * 7);
    return Array.from({ length: 7 }, (_, day) => format(addDays(weekStart, day), "yyyy-MM-dd"));
  });
  const today = todayISO();
  return (
    <div className="overflow-x-auto">
      <div className="grid w-max grid-flow-col grid-rows-7 gap-1">
        {weeks.flatMap((week) =>
          week.map((date) => {
            const active = done.has(date);
            const future = date > today;
            return (
              <button
                key={date}
                type="button"
                disabled={future}
                aria-label={date}
                onClick={() => onToggle(date)}
                className={`size-4 rounded-sm ${
                  future ? "bg-surface-2 opacity-40" : active ? "bg-gold" : "bg-surface-2"
                }`}
              />
            );
          }),
        )}
      </div>
      <p className="mt-2 text-xs text-dim">12 hafta. Katakni bosib belgilash mumkin.</p>
    </div>
  );
}
