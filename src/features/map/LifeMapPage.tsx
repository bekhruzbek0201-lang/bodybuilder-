import { useLiveQuery } from "dexie-react-hooks";
import { addDays, format, parseISO } from "date-fns";
import { useState } from "react";
import { Header } from "@/components/layout/Header";
import { Card } from "@/components/ui/Card";
import { CHAPTERS, TOTAL_DAYS } from "@/lib/life/constants";
import { Link } from "@tanstack/react-router";
import { db } from "@/lib/life/db";
import { dayNumber, progressPct, yearIndex } from "@/lib/life/date";
import { useSettings } from "@/stores/useSettings";
import { WeeksGrid } from "@/features/map/WeeksGrid";
import { YearBlock } from "@/features/map/YearBlock";

export function LifeMapPage() {
  const dayOne = useSettings((state) => state.dayOneDate);
  const days = useLiveQuery(() => db.days.toArray(), [], []);
  const phases = useLiveQuery(() => db.compass.where("kind").equals("phase").sortBy("order"), [], []);
  const groups = (phases ?? []).map((phase) => ({
    id: phase.id,
    title: phase.title,
    note: phase.note,
    years: CHAPTERS.filter((item) => item.year >= (phase.fromYear ?? 1) && item.year <= (phase.toYear ?? 15)),
  }));
  const covered = new Set(groups.flatMap((group) => group.years.map((item) => item.year)));
  const rest = CHAPTERS.filter((item) => !covered.has(item.year));
  if (rest.length) groups.push({ id: "rest", title: "Boshqa yillar", note: "Hech bir bosqichga kiritilmagan", years: rest });
  const current = yearIndex(dayOne);
  const [selected, setSelected] = useState(current);
  const logged = new Set(
    (days ?? [])
      .filter((day) => day.journal || day.gratitude || day.learned || day.rating > 0)
      .map((day) => day.id),
  );
  const start = dayOne
    ? format(addDays(parseISO(dayOne), selected * 365), "yyyy-MM-dd")
    : format(new Date(), "yyyy-MM-dd");
  const chapter = CHAPTERS[selected];

  return (
    <div>
      <Header title="Xarita" back />
      <div className="grid gap-5 px-4">
        <Card className="hover:shadow-none">
          <p className="text-sm text-dim">15 yil · {TOTAL_DAYS} kun</p>
          <p className="font-serif text-4xl text-gold tabular-nums">{Math.max(dayNumber(dayOne), 0)}</p>
          <p className="text-sm text-dim">{progressPct(dayOne)}% yo'l bosildi</p>
        </Card>
        <Link to="/compass" className="text-sm text-gold">
          Bosqichlarni Kompasda tahrirlash
        </Link>
        {groups.map((phase) => (
          <section key={phase.id} className="grid gap-2">
            <div>
              <h2 className="font-serif text-2xl text-gold">{phase.title}</h2>
              {phase.note && <p className="text-sm text-dim">{phase.note}</p>}
            </div>
            {phase.years.map((item) => (
              <YearBlock
                key={item.year}
                ageLabel={item.ageLabel}
                title={item.title}
                current={item.year - 1 === current && dayNumber(dayOne) > 0}
                selected={item.year - 1 === selected}
                onSelect={() => setSelected(item.year - 1)}
              />
            ))}
          </section>
        ))}
        <section>
          <h2 className="mb-2 font-serif text-2xl">
            {chapter?.ageLabel} yosh · haftalar
          </h2>
          <WeeksGrid startISO={start} logged={logged} />
        </section>
      </div>
    </div>
  );
}
