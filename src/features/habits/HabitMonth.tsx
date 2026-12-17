import { addMonths, endOfMonth, format, startOfMonth } from "date-fns";
import { uz } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { todayISO } from "@/lib/life/date";
import { isScheduled } from "@/lib/life/streaks";

const WEEKDAYS = ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"];

/** Month calendar of one habit's history; past days can be toggled. */
export function HabitMonth({
  dates,
  days,
  color,
  onToggle,
}: {
  dates: Set<string>;
  days?: number[];
  color: string;
  onToggle: (date: string) => void;
}) {
  const [offset, setOffset] = useState(0);
  const base = addMonths(new Date(), offset);
  const first = startOfMonth(base);
  const last = endOfMonth(base);
  const lead = (first.getDay() + 6) % 7;
  const count = last.getDate();
  const today = todayISO();
  const cells = Array.from({ length: count }, (_, index) =>
    format(new Date(first.getFullYear(), first.getMonth(), index + 1, 12), "yyyy-MM-dd"),
  );
  const monthDone = cells.filter((day) => dates.has(day)).length;

  return (
    <div className="rounded-card border border-line p-3">
      <div className="mb-2 flex items-center justify-between">
        <button type="button" aria-label="Oldingi oy" onClick={() => setOffset(offset - 1)} className="grid size-10 place-items-center text-dim">
          <ChevronLeft className="size-5" />
        </button>
        <p className="text-sm capitalize">
          {format(base, "LLLL yyyy", { locale: uz })} · <span className="text-gold tabular-nums">{monthDone}</span> kun
        </p>
        <button
          type="button"
          aria-label="Keyingi oy"
          disabled={offset >= 0}
          onClick={() => setOffset(offset + 1)}
          className="grid size-10 place-items-center text-dim disabled:opacity-30"
        >
          <ChevronRight className="size-5" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-dim">
        {WEEKDAYS.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {Array.from({ length: lead }, (_, index) => (
          <span key={`lead-${index}`} />
        ))}
        {cells.map((day) => {
          const done = dates.has(day);
          const future = day > today;
          const planned = isScheduled(days, day);
          return (
            <button
              key={day}
              type="button"
              disabled={future}
              aria-label={`${day} ${done ? "bajarilgan" : "bajarilmagan"}`}
              aria-pressed={done}
              onClick={() => onToggle(day)}
              className={cn(
                "aspect-square rounded-[8px] text-xs tabular-nums transition",
                done ? "text-ink" : planned ? "bg-surface-2" : "bg-transparent text-dim/60",
                day === today && "ring-1 ring-gold",
                future && "opacity-30",
              )}
              style={done ? { background: color } : undefined}
            >
              {Number(day.slice(8))}
            </button>
          );
        })}
      </div>
    </div>
  );
}
