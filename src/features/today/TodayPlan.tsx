import { Link } from "@tanstack/react-router";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowRight, CloudOff, Compass } from "lucide-react";
import { useCloudState } from "@/features/settings/CloudPanel";
import { db } from "@/lib/life/db";
import { todayISO } from "@/lib/life/date";
import { featuredMemory } from "@/lib/life/memories";
import { periodId, periodKey } from "@/lib/life/period";
import { MemoryCard } from "@/features/memories/MemoriesPage";

export function TodayPlan() {
  const now = new Date();
  const today = todayISO(now);
  const weekKey = periodKey("week", now);
  const monthKey = periodKey("month", now);
  const plans = useLiveQuery(
    () => db.periods.bulkGet([periodId("day", today), periodId("week", weekKey), periodId("month", monthKey)]),
    [today, weekKey, monthKey],
  );
  const [day, week, month] = plans ?? [];
  const priorities = day?.priorities ?? [];
  const done = priorities.filter((item) => item.done).length;

  return (
    <section className="rounded-card border border-line bg-surface p-4">
      <div className="flex items-center justify-between">
        <p className="text-xs tracking-widest text-gold uppercase">Bugungi reja</p>
        {priorities.length > 0 && (
          <span className="text-xs text-dim tabular-nums">
            {done}/{priorities.length} ustuvor
          </span>
        )}
      </div>
      {day?.focus ? (
        <p className="mt-2 font-serif text-2xl leading-snug">{day.focus}</p>
      ) : (
        <p className="mt-2 text-sm text-dim">Bugungi diqqat markazi hali belgilanmagan.</p>
      )}
      {(week?.focus || month?.focus) && (
        <div className="mt-3 grid gap-1 border-t border-line pt-3 text-sm">
          {week?.focus && (
            <p>
              <span className="text-dim">Hafta: </span>
              {week.focus}
            </p>
          )}
          {month?.focus && (
            <p>
              <span className="text-dim">Oy: </span>
              {month.focus}
            </p>
          )}
        </div>
      )}
      <Link
        to="/plan"
        search={{ tab: "day" }}
        className="mt-3 flex min-h-11 items-center justify-center gap-2 rounded-btn border border-gold/50 text-sm text-gold"
      >
        <Compass className="size-4" />
        {day?.focus ? "Rejani ochish" : "Kunni rejalash"}
        <ArrowRight className="size-4" />
      </Link>
    </section>
  );
}

export function TodayMemory() {
  const today = todayISO();
  const days = useLiveQuery(() => db.days.toArray(), [], []);
  const hit = featuredMemory(days ?? [], today);
  if (!hit) return null;
  return (
    <section className="grid gap-2">
      <div className="flex items-baseline justify-between">
        <h2 className="font-serif text-2xl">Xotira</h2>
        <Link to="/memories" className="text-sm text-gold">
          Barchasi
        </Link>
      </div>
      <MemoryCard hit={hit} />
    </section>
  );
}

export function CloudNudge() {
  const cloud = useCloudState();
  if (cloud) return null;
  return (
    <Link
      to="/settings"
      hash="cloud"
      className="flex items-center gap-3 rounded-card border border-gold/40 bg-surface-2 p-3 text-sm"
    >
      <CloudOff className="size-5 shrink-0 text-gold" />
      <span className="min-w-0 flex-1">
        Bulutli nusxa yoqilmagan. Telefon yo'qolsa, 15 yillik yozuvlar ham yo'qoladi.
      </span>
      <ArrowRight className="size-4 shrink-0 text-gold" />
    </Link>
  );
}
