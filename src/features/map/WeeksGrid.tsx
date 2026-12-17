import { addDays, format, parseISO } from "date-fns";
import { useNavigate } from "@tanstack/react-router";
import { cn } from "@/lib/cn";
import { todayISO } from "@/lib/life/date";

export function WeeksGrid({
  startISO,
  logged,
}: {
  startISO: string;
  logged: Set<string>;
}) {
  const navigate = useNavigate();
  const today = todayISO();
  const weeks = Array.from({ length: 52 }, (_, index) => {
    const start = format(addDays(parseISO(startISO), index * 7), "yyyy-MM-dd");
    const days = Array.from({ length: 7 }, (_, day) => format(addDays(parseISO(start), day), "yyyy-MM-dd"));
    const hasNote = days.some((day) => logged.has(day));
    const current = days.some((day) => day === today);
    const future = days[0] > today;
    return { index, start, hasNote, current, future };
  });

  return (
    <div>
      <div className="weeks-grid">
        {weeks.map((week) => (
          <button
            key={week.start}
            type="button"
            aria-label={`${week.index + 1}-hafta`}
            onClick={() => void navigate({ to: "/journal/$date", params: { date: week.start } })}
            className={cn(
              "aspect-square rounded-full border",
              week.current && "border-gold",
              week.hasNote && "bg-gold border-gold",
              !week.hasNote && !week.future && "border-line bg-surface-2",
              week.future && !week.current && "border-line bg-transparent opacity-40",
            )}
          />
        ))}
      </div>
      <p className="mt-2 text-xs text-dim">52 hafta. Oltin nuqta — yozilgan hafta. Bossa, jurnal ochiladi.</p>
    </div>
  );
}
