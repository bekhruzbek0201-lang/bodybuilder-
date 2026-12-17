import { Link } from "@tanstack/react-router";
import { addYears, format, parseISO, subDays } from "date-fns";
import { useLiveQuery } from "dexie-react-hooks";
import { Compass, Target } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { cn } from "@/lib/cn";
import { dayNumber, progressPct, yearIndex } from "@/lib/life/date";
import { db } from "@/lib/life/db";
import { progressOf } from "@/lib/life/progress";
import { useGoals } from "@/stores/useGoals";
import { useSettings } from "@/stores/useSettings";
import { PlanTabs } from "@/features/plan/PlanPage";

/** The 15-year layer of the planner: future self, life phases, 15y goals and yearly chapters. */
export function LifePlan() {
  const dayOne = useSettings((state) => state.dayOneDate);
  const openEditor = useGoals((state) => state.openEditor);
  const goals = useLiveQuery(() => db.goals.toArray(), [], []);
  const tasks = useLiveQuery(() => db.tasks.toArray(), [], []);
  const phases = useLiveQuery(() => db.compass.where("kind").equals("phase").sortBy("order"), [], []);
  const future = useLiveQuery(() => db.compass.get("futureSelf"), []);
  const yearPlans = useLiveQuery(() => db.periods.where("kind").equals("year").toArray(), [], []);
  const current = yearIndex(dayOne) + 1;
  const started = dayNumber(dayOne) > 0;
  const longGoals = (goals ?? []).filter((goal) => goal.level === "15y");

  const years = dayOne
    ? Array.from({ length: 15 }, (_, index) => {
        const start = addYears(parseISO(dayOne), index);
        const end = subDays(addYears(parseISO(dayOne), index + 1), 1);
        return { n: index + 1, start, end, key: format(start, "yyyy") };
      })
    : [];

  return (
    <>
      <Header title="Reja" />
      <div className="grid gap-5 px-5 pb-8">
        <PlanTabs active="life" />

        <section className="rounded-card border border-line bg-surface p-4">
          <p className="text-xs uppercase tracking-[0.18em] text-dim">15 yillik yo'l</p>
          {dayOne ? (
            <>
              <p className="mt-1 font-serif text-2xl">
                {started ? `${current}-yil · ${dayNumber(dayOne)}-kun` : "Yo'l hali boshlanmagan"}
              </p>
              <div className="mt-3">
                <ProgressBar value={progressPct(dayOne)} />
              </div>
              <p className="mt-1 text-xs text-dim tabular-nums">Umumiy yo'lning {progressPct(dayOne)}% bosib o'tildi</p>
            </>
          ) : (
            <p className="mt-1 text-sm text-dim">Sozlamalarda 1-kun sanasini belgila.</p>
          )}
        </section>

        <section className="grid gap-2">
          <div className="flex items-baseline justify-between">
            <h2 className="font-serif text-2xl">Kelajakdagi men</h2>
            <Link to="/compass" className="text-sm text-gold">
              Kompas
            </Link>
          </div>
          {future?.note ? (
            <p className="line-clamp-5 whitespace-pre-line rounded-card border border-line bg-surface p-4 font-serif text-lg leading-relaxed">
              {future.note}
            </p>
          ) : (
            <Link to="/compass" className="flex min-h-11 items-center gap-2 rounded-btn border border-dashed border-line px-3 text-sm text-dim">
              <Compass className="size-4 text-gold" />
              15 yildan keyingi o'zingni Kompasda tasvirla
            </Link>
          )}
        </section>

        <section className="grid gap-2">
          <div className="flex items-baseline justify-between">
            <h2 className="font-serif text-2xl">15 yillik maqsadlar</h2>
            <button type="button" onClick={() => openEditor(null, null, "15y")} className="min-h-9 text-sm text-gold">
              + Maqsad
            </button>
          </div>
          {longGoals.length === 0 && <p className="text-sm text-dim">Eng katta orzularingni shu yerga yoz va yillik maqsadlarga bo'l.</p>}
          <ul className="grid gap-2">
            {longGoals.map((goal) => {
              const pct = progressOf(goal, goals ?? [], tasks ?? []);
              const kids = (goals ?? []).filter((row) => row.parentId === goal.id).length;
              return (
                <li key={goal.id}>
                  <button type="button" onClick={() => openEditor(goal.id)} className="w-full rounded-btn border border-line bg-surface p-3 text-left">
                    <div className="mb-2 flex items-center gap-2 text-sm">
                      <Target className="size-4 shrink-0 text-gold" />
                      <span className="min-w-0 flex-1 truncate">{goal.title}</span>
                      <span className="text-xs text-dim">{kids} qadam</span>
                    </div>
                    <ProgressBar value={pct} />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        {(phases ?? []).length > 0 && (
          <section className="grid gap-2">
            <h2 className="font-serif text-2xl">Hayot bosqichlari</h2>
            <ol className="grid gap-2">
              {(phases ?? []).map((phase) => {
                const active = started && phase.fromYear && phase.toYear && current >= phase.fromYear && current <= phase.toYear;
                return (
                  <li key={phase.id} className={cn("rounded-btn border p-3", active ? "border-gold bg-gold/10" : "border-line bg-surface")}>
                    <p className="text-xs text-dim">
                      {phase.fromYear && phase.toYear ? `${phase.fromYear}–${phase.toYear}-yillar` : "Bosqich"}
                      {active && " · hozir"}
                    </p>
                    <p className="font-medium">{phase.title}</p>
                    {phase.note && <p className="mt-1 text-sm text-dim">{phase.note}</p>}
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        {years.length > 0 && (
          <section className="grid gap-2">
            <h2 className="font-serif text-2xl">Yillar boblari</h2>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {years.map((year) => {
                const plan = (yearPlans ?? []).find((row) => row.id === `year:${year.key}`);
                const state = year.n < current ? "past" : year.n === current && started ? "now" : "future";
                return (
                  <Link
                    key={year.n}
                    to="/plan"
                    search={{ tab: "year", key: year.key }}
                    className={cn(
                      "rounded-btn border p-2",
                      state === "now" ? "border-gold bg-gold/10" : "border-line bg-surface",
                      state === "future" && "opacity-75",
                    )}
                  >
                    <p className="font-serif text-xl text-gold tabular-nums">{year.n}</p>
                    <p className="text-[11px] text-dim tabular-nums">{format(year.start, "yyyy.MM")}</p>
                    <p className="truncate text-[11px]">{plan?.focus || (state === "past" ? "o'tdi" : "reja yo'q")}</p>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
