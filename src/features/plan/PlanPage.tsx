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
  periodTitle,
  shiftKey,
} from "@/lib/life/period";
import { loadPeriodStats, type PeriodStats } from "@/lib/life/periodStats";
import type { PeriodKind } from "@/lib/life/types";
import { usePeriod } from "@/features/plan/usePeriod";
import { PeriodCalendar } from "@/features/plan/PeriodCalendar";

const KINDS: PeriodKind[] = ["day", "week", "month", "year"];

const FOCUS_HINT: Record<PeriodKind, string> = {
  day: "Bugun nimaga e'tibor qarataman?",
  week: "Bu haftaning bitta asosiy maqsadi",
  month: "Bu oy kim bo'lib chiqmoqchiman?",
  year: "Bu yilning mavzusi va katta natijasi",
};

const PARENT: Partial<Record<PeriodKind, PeriodKind>> = { day: "week", week: "month", month: "year" };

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
        <div role="tablist" aria-label="Davr" className="grid grid-cols-4 rounded-btn border border-line bg-surface p-1">
          {KINDS.map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={item === kind}
              onClick={() => go(item)}
              className={cn(
                "min-h-10 rounded-[10px] text-sm transition duration-200",
                item === kind ? "bg-gold font-medium text-ink" : "text-dim hover:text-text",
              )}
            >
              {PERIOD_LABEL[item]}
            </button>
          ))}
        </div>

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

            {(goals ?? []).length > 0 && (
              <section className="grid gap-2">
                <div className="flex items-baseline justify-between">
                  <h2 className="font-serif text-2xl">Maqsadlar</h2>
                  <Link to="/goals" className="text-sm text-gold">
                    Barchasi
                  </Link>
                </div>
                <ul className="grid gap-2">
                  {(goals ?? []).slice(0, 5).map((goal) => (
                    <li key={goal.id} className="rounded-btn border border-line bg-surface p-3">
                      <div className="mb-2 flex items-center gap-2 text-sm">
                        <Target className="size-4 shrink-0 text-gold" />
                        <span className="min-w-0 flex-1 truncate">{goal.title}</span>
                      </div>
                      <ProgressBar value={goal.progress} />
                    </li>
                  ))}
                </ul>
              </section>
            )}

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

/** Accepts yyyy, yyyy-MM or yyyy-MM-dd and returns a local-noon Date. */
function looseDate(value: string): Date {
  const full = value.length === 4 ? `${value}-01-01` : value.length === 7 ? `${value}-01` : value;
  const parsed = new Date(`${full}T12:00:00`);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}
