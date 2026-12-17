import { Link, useNavigate } from "@tanstack/react-router";
import { getDay, parseISO } from "date-fns";
import { cn } from "@/lib/cn";
import { todayISO } from "@/lib/life/date";
import { isDayWritten, type PeriodStats } from "@/lib/life/periodStats";
import type { PeriodKind } from "@/lib/life/types";

const WEEKDAYS = ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"];
const MONTHS = ["Yan", "Fev", "Mar", "Apr", "May", "Iyn", "Iyl", "Avg", "Sen", "Okt", "Noy", "Dek"];

function tone(stats: PeriodStats, day: string): string {
  const entry = stats.dayMap[day];
  const rating = entry?.rating ?? 0;
  if (rating >= 4) return "bg-gold text-ink";
  if (rating >= 1) return "bg-gold/45 text-text";
  if (entry && isDayWritten(entry)) return "bg-gold/25 text-text";
  if ((stats.habitDoneByDay[day] ?? 0) > 0) return "bg-surface-2 text-text ring-1 ring-gold/40";
  return "bg-surface-2 text-dim";
}

export function PeriodCalendar({ kind, stats }: { kind: PeriodKind; stats: PeriodStats }) {
  const today = todayISO();
  const navigate = useNavigate();

  if (kind === "year" || kind === "quarter") {
    const perMonth = Array.from({ length: 12 }, () => ({ written: 0, rating: 0, rated: 0 }));
    for (const entry of Object.values(stats.dayMap)) {
      const month = Number(entry.id.slice(5, 7)) - 1;
      if (isDayWritten(entry)) perMonth[month].written += 1;
      if (entry.rating) {
        perMonth[month].rating += entry.rating;
        perMonth[month].rated += 1;
      }
    }
    const year = stats.from.slice(0, 4);
    const first = kind === "quarter" ? Number(stats.from.slice(5, 7)) - 1 : 0;
    const months = kind === "quarter" ? [first, first + 1, first + 2] : perMonth.map((_, index) => index);
    return (
      <div className={cn("grid gap-2", kind === "quarter" ? "grid-cols-3" : "grid-cols-4")}>
        {months.map((index) => {
          const month = perMonth[index];
          const key = `${year}-${String(index + 1).padStart(2, "0")}`;
          return (
            <button
              key={key}
              type="button"
              onClick={() => void navigate({ to: "/plan", search: { tab: "month", key } })}
              className="rounded-btn border border-line bg-surface p-2 text-left"
            >
              <p className="text-xs text-dim">{MONTHS[index]}</p>
              <p className="font-serif text-xl text-gold tabular-nums">{month.written}</p>
              <p className="text-[11px] text-dim">
                {month.rated ? `${(month.rating / month.rated).toFixed(1)} ★` : "kun"}
              </p>
            </button>
          );
        })}
      </div>
    );
  }

  const offset = kind === "month" ? (getDay(parseISO(stats.from)) + 6) % 7 : 0;
  return (
    <div>
      <div className="mb-1 grid grid-cols-7 gap-1.5 text-center text-[11px] text-dim">
        {WEEKDAYS.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {Array.from({ length: offset }, (_, index) => (
          <span key={`pad-${index}`} />
        ))}
        {stats.days.map((day) => (
          <Link
            key={day}
            to="/journal/$date"
            params={{ date: day }}
            aria-label={day}
            className={cn(
              "grid aspect-square place-items-center rounded-[10px] text-xs tabular-nums transition duration-200 hover:brightness-110",
              tone(stats, day),
              day === today && "outline-2 outline-offset-1 outline-gold",
              day > today && "opacity-40",
            )}
          >
            {Number(day.slice(8))}
          </Link>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-dim">To'q oltin — yaxshi kun (4–5★). Kunni bossang, o'sha bet ochiladi.</p>
    </div>
  );
}
