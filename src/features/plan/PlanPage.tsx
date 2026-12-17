import { Link, useNavigate } from "@tanstack/react-router";
import { useLiveQuery } from "dexie-react-hooks";
import { Check, ChevronLeft, ChevronRight, Plus, Target, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Header } from "@/components/layout/Header";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Stars } from "@/components/ui/Stars";
import { Textarea } from "@/components/ui/Textarea";
import { cn } from "@/lib/cn";
import { db, uid } from "@/lib/life/db";
import {
  PERIOD_GOAL_LEVELS,
  PERIOD_LABEL,
  PRIORITY_LIMIT,
  periodId,
  periodKey,
  periodRange,
  periodTitle,
  shiftKey,
} from "@/lib/life/period";
import { loadPeriodStats, type PeriodStats } from "@/lib/life/periodStats";
import type { PeriodKind } from "@/lib/life/types";
import { usePeriod } from "@/features/plan/usePeriod";
import { DaySchedule } from "@/features/today/DaySchedule";
import { progressOf } from "@/lib/life/progress";
import { useGoals } from "@/stores/useGoals";
import { useUi } from "@/stores/useUi";
import { PeriodCalendar } from "@/features/plan/PeriodCalendar";

const TABS: { id: PeriodKind | "life"; label: string }[] = [
  { id: "day", label: "Kun" },
  { id: "week", label: "Hafta" },
  { id: "month", label: "Oy" },
  { id: "quarter", label: "Chorak" },
  { id: "year", label: "Yil" },
  { id: "life", label: "15 yil" },
];

const FOCUS_HINT: Record<PeriodKind, string> = {
  day: "Bugun nimaga e'tibor qarataman?",
  week: "Bu haftaning bitta asosiy maqsadi",
  month: "Bu oy kim bo'lib chiqmoqchiman?",
  quarter: "Shu 3 oyda qaysi katta natijaga erishaman?",
  year: "Bu yilning mavzusi va katta natijasi",
};

const PARENT: Partial<Record<PeriodKind, PeriodKind>> = { day: "week", week: "month", month: "quarter", quarter: "year" };

export function PlanTabs({ active }: { active: PeriodKind | "life" }) {
  const navigate = useNavigate();
  return (
    <div role="tablist" aria-label="Davr" className="grid grid-cols-6 rounded-btn border border-line bg-surface p-1">
      {TABS.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={item.id === active}
          onClick={() => void navigate({ to: "/plan", search: { tab: item.id } })}
          className={cn(
            "min-h-10 rounded-[10px] px-0.5 text-[13px] transition duration-200",
            item.id === active ? "bg-gold font-medium text-ink" : "text-dim hover:text-text",
          )}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

export function PlanPage({ kind, periodKeyParam }: { kind: PeriodKind; periodKeyParam?: string }) {
  const navigate = useNavigate();
  const currentKey = periodKey(kind, new Date());
  const key = periodKeyParam ? periodKey(kind, looseDate(periodKeyParam)) : currentKey;
  const { plan, update, saved } = usePeriod(kind, key);
  const [draft, setDraft] = useState("");
  const [stats, setStats] = useState<PeriodStats | null>(null);

  const parentKind = PARENT[kind];
  const parentKey = parentKind ? periodKey(parentKind, looseDate(key)) : null;
  const parent = useLiveQuery(
    () => (parentKind && parentKey ? db.periods.get(periodId(parentKind, parentKey)) : undefined),
    [parentKind, parentKey],
  );
  const goals = useLiveQuery(
    () =>
      db.goals
        .filter((goal) => goal.status !== "paused" && PERIOD_GOAL_LEVELS[kind].includes(goal.level))
        .toArray(),
    [kind],
    [],
  );
  const allGoals = useLiveQuery(() => db.goals.toArray(), [], []);
  const allTasks = useLiveQuery(() => db.tasks.toArray(), [], []);
  const openEditor = useGoals((state) => state.openEditor);
  const openTask = useUi((state) => state.openTask);
  const range = periodRange(kind, key);
  const rangeTasks = (allTasks ?? []).filter(
    (task) => task.dueDate !== null && task.dueDate >= range.from && task.dueDate <= range.to,
  );
  const openInRange = rangeTasks.filter((task) => !task.done);
  const plannedMinutes = openInRange.reduce((sum, task) => sum + (task.estimate ?? 0), 0);
  const logsVersion = useLiveQuery(
    async () => `${await db.days.count()}-${await db.habitLogs.count()}-${await db.tasks.count()}`,
    [],
  );

  useEffect(() => {
    let alive = true;
    void loadPeriodStats(kind, key).then((next) => alive && setStats(next));
    return () => {
      alive = false;
    };
  }, [kind, key, logsVersion]);

  function go(nextKind: PeriodKind, nextKey?: string) {
    void navigate({ to: "/plan", search: { tab: nextKind, key: nextKey } });
  }

  const limit = PRIORITY_LIMIT[kind];
  const priorities = plan?.priorities ?? [];
  const donePriorities = priorities.filter((item) => item.done).length;
  const isPast = key < currentKey;
  const isCurrent = key === currentKey;

  function addPriority() {
    const title = draft.trim();
    if (!title || !plan || priorities.length >= limit) return;
    update({ priorities: [...priorities, { id: uid(), title, done: false }] });
    setDraft("");
  }

  return (
    <div>
      <Header title="Reja" action={saved ? <span className="pr-2 text-xs text-gold">Saqlandi</span> : undefined} />
      <div className="grid gap-5 px-4 pb-6">
        <PlanTabs active={kind} />

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Oldingi"
            onClick={() => go(kind, shiftKey(kind, key, -1))}
            className="grid size-11 place-items-center rounded-btn border border-line text-dim"
          >
            <ChevronLeft className="size-5" />
          </button>
          <div className="min-w-0 flex-1 text-center">
            <p className="truncate font-serif text-2xl capitalize">{periodTitle(kind, key)}</p>
            <p className="text-xs text-dim">
              {isCurrent ? "Hozirgi davr" : isPast ? "O'tgan davr — xotira va sharh" : "Oldindan reja"}
            </p>
          </div>
          <button
            type="button"
            aria-label="Keyingi"
            onClick={() => go(kind, shiftKey(kind, key, 1))}
            className="grid size-11 place-items-center rounded-btn border border-line text-dim"
          >
            <ChevronRight className="size-5" />
          </button>
        </div>
        {!isCurrent && (
          <button type="button" onClick={() => go(kind)} className="-mt-3 text-sm text-gold">
            Hozirgi {PERIOD_LABEL[kind].toLowerCase()}ga qaytish
          </button>
        )}

        {parent?.focus && parentKind && (
          <button
            type="button"
            onClick={() => go(parentKind, parentKey ?? undefined)}
            className="rounded-card border border-line bg-surface-2 px-4 py-3 text-left"
          >
            <p className="text-xs tracking-widest text-gold uppercase">{PERIOD_LABEL[parentKind]} diqqati</p>
            <p className="mt-1 text-sm">{parent.focus}</p>
          </button>
        )}

        {!plan ? (
          <p className="text-sm text-dim">Ochilmoqda…</p>
        ) : (
          <>
            <section className="grid gap-2">
              <h2 className="font-serif text-2xl">Diqqat markazi</h2>
              <Textarea
                aria-label="Diqqat markazi"
                className="min-h-20"
                placeholder={FOCUS_HINT[kind]}
                value={plan.focus}
                onChange={(event) => update({ focus: event.target.value })}
              />
            </section>

            <section className="grid gap-2">
              <div className="flex items-baseline justify-between">
                <h2 className="font-serif text-2xl">Ustuvor ishlar</h2>
                <span className="text-xs text-dim tabular-nums">
                  {donePriorities}/{priorities.length} · max {limit}
                </span>
              </div>
              {priorities.length > 0 && (
                <ProgressBar value={priorities.length ? (donePriorities / priorities.length) * 100 : 0} />
              )}
              <ul className="grid gap-2">
                {priorities.map((item) => (
                  <li key={item.id} className="flex items-center gap-2 rounded-btn border border-line bg-surface px-2">
                    <button
                      type="button"
                      aria-label={item.done ? "Qaytarish" : "Bajarildi"}
                      onClick={() =>
                        update({
                          priorities: priorities.map((row) => (row.id === item.id ? { ...row, done: !row.done } : row)),
                        })
                      }
                      className={cn(
                        "grid size-11 shrink-0 place-items-center",
                      )}
                    >
                      <span
                        className={cn(
                          "grid size-5 place-items-center rounded-full border",
                          item.done ? "border-gold bg-gold text-ink" : "border-gold",
                        )}
                      >
                        {item.done && <Check className="size-3.5" />}
                      </span>
                    </button>
                    <span className={cn("min-w-0 flex-1 py-3 text-sm", item.done && "text-dim line-through")}>
                      {item.title}
                    </span>
                    <button
                      type="button"
                      aria-label="O'chirish"
                      onClick={() => update({ priorities: priorities.filter((row) => row.id !== item.id) })}
                      className="grid size-11 shrink-0 place-items-center text-dim hover:text-danger"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
              {priorities.length < limit && (
                <form
                  className="flex gap-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    addPriority();
                  }}
                >
                  <input
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    placeholder="Yangi ustuvor ish"
                    aria-label="Yangi ustuvor ish"
                    className="min-h-11 min-w-0 flex-1 rounded-btn border border-line bg-surface-2 px-3 outline-none focus:border-gold"
                  />
                  <button
                    type="submit"
                    aria-label="Qo'shish"
                    className="grid size-11 place-items-center rounded-btn bg-gold text-ink"
                  >
                    <Plus className="size-5" />
                  </button>
                </form>
              )}
            </section>

            {stats && (
              <section className="grid gap-3">
                <h2 className="font-serif text-2xl">Natijalar</h2>
                <div className="grid grid-cols-2 gap-2">
                  <Metric label="Bajarilgan vazifa" value={`${stats.tasksDone}`} />
                  <Metric label="Odatlar" value={stats.habitCount ? `${stats.habitPct}%` : "—"} />
                  <Metric
                    label="Yozilgan kun"
                    value={`${stats.writtenDays}/${Math.max(stats.elapsedDays, kind === "day" ? 1 : 0)}`}
                  />
                  <Metric label="O'rtacha baho" value={stats.avgRating ? `${stats.avgRating} ★` : "—"} />
                  {kind !== "day" && <Metric label="O'qish (soat)" value={`${stats.studyHours}`} />}
                  {kind !== "day" && (
                    <Metric label="Xarajat" value={stats.expense ? stats.expense.toLocaleString("uz-UZ") : "0"} />
                  )}
                </div>
                {kind !== "day" && <PeriodCalendar kind={kind} stats={stats} />}
                {kind === "day" && (
                  <Link
                    to="/journal/$date"
                    params={{ date: key }}
                    className="flex min-h-11 items-center justify-center rounded-btn border border-line text-sm text-gold"
                  >
                    Shu kun betini ochish
                  </Link>
                )}
              </section>
            )}

            {kind === "day" && (
              <section className="grid gap-2">
                <h2 className="font-serif text-2xl">Vaqt rejasi</h2>
                <DaySchedule date={key} />
              </section>
            )}

            <section className="grid gap-2">
              <div className="flex items-baseline justify-between">
                <h2 className="font-serif text-2xl">Muddatli vazifalar</h2>
                <button type="button" onClick={() => openTask(undefined, { dueDate: kind === "day" ? key : range.to })} className="min-h-9 text-sm text-gold">
                  + Vazifa
                </button>
              </div>
              {rangeTasks.length === 0 ? (
                <p className="text-sm text-dim">Bu davrga muddat qo'yilgan vazifa yo'q.</p>
              ) : (
                <>
                  <ul className="grid gap-1.5">
                    {[...rangeTasks]
                      .sort((a, b) => Number(a.done) - Number(b.done) || (a.dueDate ?? "").localeCompare(b.dueDate ?? "") || b.priority - a.priority)
                      .slice(0, 8)
                      .map((task) => (
                        <li key={task.id}>
                          <button
                            type="button"
                            onClick={() => openTask(task.id)}
                            className="flex min-h-11 w-full items-center gap-3 rounded-btn border border-line bg-surface px-3 text-left text-sm"
                          >
                            <span className={cn("size-4 shrink-0 rounded-full border border-gold", task.done && "bg-gold")} />
                            <span className={cn("min-w-0 flex-1 truncate", task.done && "text-dim line-through")}>{task.title}</span>
                            {kind !== "day" && task.dueDate && <span className="text-xs text-dim">{task.dueDate.slice(5)}</span>}
                          </button>
                        </li>
                      ))}
                  </ul>
                  <p className="text-xs text-dim">
                    {openInRange.length} ochiq · {rangeTasks.length - openInRange.length} bajarilgan
                    {plannedMinutes > 0 && ` · taxminan ${Math.round(plannedMinutes / 6) / 10} soat ish`}
                    {kind === "day" && plannedMinutes > 8 * 60 && " — bir kunga ko'p. Ba'zilarini boshqa kunga ko'chirishni o'ylab ko'r."}
                  </p>
                </>
              )}
            </section>

            <section className="grid gap-2">
              <div className="flex items-baseline justify-between">
                <h2 className="font-serif text-2xl">{PERIOD_LABEL[kind]} maqsadlari</h2>
                <div className="flex gap-3">
                  <button type="button" onClick={() => openEditor(null, null, kind)} className="min-h-9 text-sm text-gold">
                    + Maqsad
                  </button>
                  <Link to="/goals" className="flex min-h-9 items-center text-sm text-dim">
                    Daraxt
                  </Link>
                </div>
              </div>
              {(goals ?? []).length === 0 && <p className="text-sm text-dim">Bu darajada maqsad yo'q. Yuqori maqsadni kichik qadamga ajrat.</p>}
              <ul className="grid gap-2">
                {(goals ?? []).slice(0, 6).map((goal) => {
                  const pct = progressOf(goal, allGoals ?? [], allTasks ?? []);
                  const parentGoal = (allGoals ?? []).find((row) => row.id === goal.parentId);
                  return (
                    <li key={goal.id}>
                      <button type="button" onClick={() => openEditor(goal.id)} className="w-full rounded-btn border border-line bg-surface p-3 text-left">
                        <div className="mb-1 flex items-center gap-2 text-sm">
                          <Target className="size-4 shrink-0 text-gold" />
                          <span className="min-w-0 flex-1 truncate">{goal.title}</span>
                          <span className="text-xs text-dim tabular-nums">{pct}%</span>
                        </div>
                        {parentGoal && <p className="mb-2 truncate pl-6 text-xs text-dim">↑ {parentGoal.title}</p>}
                        <ProgressBar value={pct} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section className="grid gap-3 rounded-card border border-line bg-surface p-4">
              <div>
                <h2 className="font-serif text-2xl">{PERIOD_LABEL[kind]} sharhi</h2>
                <p className="text-sm text-dim">
                  {isPast || isCurrent
                    ? "Yakunida halol javob yoz — 15 yildan keyin shu sahifani o'qiysan."
                    : "Bu davr kelganda sharh yoziladi."}
                </p>
              </div>
              <div>
                <p className="mb-1 text-sm text-dim">Baho</p>
                <Stars value={plan.rating} onChange={(rating) => update({ rating })} />
              </div>
              <Textarea
                label="Nima yaxshi o'tdi?"
                className="min-h-20"
                value={plan.wins}
                onChange={(event) => update({ wins: event.target.value })}
              />
              <Textarea
                label="Nima qiyin bo'ldi?"
                className="min-h-20"
                value={plan.challenges}
                onChange={(event) => update({ challenges: event.target.value })}
              />
              <Textarea
                label="Saboq va keyingi qadam"
                className="min-h-20"
                value={plan.lessons}
                onChange={(event) => update({ lessons: event.target.value })}
              />
              <button
                type="button"
                onClick={() => go(kind, shiftKey(kind, key, 1))}
                className="min-h-11 rounded-btn bg-gold text-sm font-medium text-ink"
              >
                {kind === "day" ? "Ertangi kunni rejalash" : `Keyingi ${PERIOD_LABEL[kind].toLowerCase()}ni rejalash`}
              </button>
            </section>
          </>
        )}
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-btn border border-line bg-surface px-3 py-2.5">
      <p className="text-xs text-dim">{label}</p>
      <p className="font-serif text-2xl text-gold tabular-nums">{value}</p>
    </div>
  );
}

/** Accepts yyyy, yyyy-Qn, yyyy-MM or yyyy-MM-dd and returns a local-noon Date. */
export function looseDate(value: string): Date {
  const quarter = /^(\d{4})-Q([1-4])$/.exec(value);
  if (quarter) {
    const month = String((Number(quarter[2]) - 1) * 3 + 1).padStart(2, "0");
    return new Date(`${quarter[1]}-${month}-01T12:00:00`);
  }
  const full = value.length === 4 ? `${value}-01-01` : value.length === 7 ? `${value}-01` : value;
  const parsed = new Date(`${full}T12:00:00`);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}
