import { useLiveQuery } from "dexie-react-hooks";
import { useNavigate } from "@tanstack/react-router";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Stars } from "@/components/ui/Stars";
import { TOTAL_DAYS } from "@/lib/life/constants";
import { db, habitLogId } from "@/lib/life/db";
import { dayNumber, formatLong, greeting, progressPct, todayISO } from "@/lib/life/date";
import { habitIcon } from "@/lib/life/icons";
import type { Task } from "@/lib/life/types";
import { useSettings } from "@/stores/useSettings";
import { useToday } from "@/stores/useToday";
import { useUi } from "@/stores/useUi";
import { DayEndSheet } from "@/features/today/DayEndSheet";
import { TimeLine } from "@/features/today/TimeLine";
import { TopThree } from "@/features/today/TopThree";
import { CloudNudge, TodayMemory, TodayPlan } from "@/features/today/TodayPlan";
import { cn } from "@/lib/cn";
import { Link } from "@tanstack/react-router";
import { SlidersHorizontal } from "lucide-react";
import { useState, type ReactNode } from "react";
import { DaySchedule } from "@/features/today/DaySchedule";
import { TodayWidgetsSheet } from "@/features/today/TodayWidgetsSheet";
import { useWidgets, type WidgetId } from "@/lib/life/widgets";
import { isScheduled } from "@/lib/life/streaks";

export function TodayPage() {
  const name = useSettings((state) => state.userName);
  const dayOne = useSettings((state) => state.dayOneDate);
  const openDayEnd = useToday((state) => state.openDayEnd);
  const showToast = useUi((state) => state.showToast);
  const navigate = useNavigate();
  const today = todayISO();
  const tasks = useLiveQuery(() => db.tasks.toArray(), [], []);
  const habits = useLiveQuery(() => db.habits.filter((habit) => !habit.archived).toArray(), [], []);
  const logs = useLiveQuery(() => db.habitLogs.where("date").equals(today).toArray(), [today], []);
  const day = useLiveQuery(() => db.days.get(today), [today]);
  const cardsDue = useLiveQuery(() => db.flashcards.where("dueDate").belowOrEqual(today).count(), [today], 0);
  const studied = useLiveQuery(() => db.educationLogs.where("date").equals(today).toArray(), [today], []);
  const widgets = useWidgets();
  const [customize, setCustomize] = useState(false);
  const number = dayNumber(dayOne);
  const pct = progressPct(dayOne);
  const doneIds = new Set((logs ?? []).filter((log) => log.value > 0).map((log) => log.habitId));
  const todaysHabits = (habits ?? []).filter((habit) => isScheduled(habit.days, today));

  const due = (tasks ?? []).filter(
    (task) => !task.done && task.dueDate !== null && task.dueDate <= today,
  );
  const ranked = [...due].sort((a, b) => b.priority - a.priority || a.createdAt - b.createdAt);
  const top = ranked.slice(0, 3);
  const rest = ranked.slice(3);

  async function toggleTask(task: Task) {
    const done = !task.done;
    await db.tasks.update(task.id, {
      done,
      completedAt: done ? Date.now() : null,
      subtasks: done ? task.subtasks.map((item) => ({ ...item, done: true })) : task.subtasks,
    });
    showToast(done ? "Bajarildi" : "Qaytarildi");
  }

  async function toggleHabit(habitId: string) {
    const id = habitLogId(habitId, today);
    if (doneIds.has(habitId)) await db.habitLogs.delete(id);
    else await db.habitLogs.add({ id, habitId, date: today, value: 1, note: "" });
    showToast("Saqlandi");
  }

  const shown = Math.max(number, 0);

  const hours = (studied ?? []).reduce((sum, log) => sum + log.hours, 0);

  const sections: Record<WidgetId, ReactNode> = {
    focus: (
      <>
        <TodayPlan />
        <TimeLine
          tasksReady={top.length > 0 && top.every((task) => task.done)}
          habitsReady={todaysHabits.length > 0 && todaysHabits.every((habit) => doneIds.has(habit.id))}
          dayClosed={Boolean(day?.rating)}
        />
      </>
    ),
    top3: (
      <>
        <TopThree tasks={top} onToggle={(task) => void toggleTask(task)} />
        {rest.length > 0 && (
          <section>
            <h2 className="mb-2 font-serif text-2xl">Yana bugun</h2>
            <ul className="grid gap-2">
              {rest.map((task) => (
                <li key={task.id}>
                  <button
                    type="button"
                    onClick={() => void toggleTask(task)}
                    className="flex min-h-12 w-full items-center gap-3 rounded-btn border border-line px-3 text-left"
                  >
                    <span className="size-4 rounded-full border border-gold" aria-hidden />
                    {task.title}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </>
    ),
    schedule: (
      <section className="grid gap-2">
        <div className="flex items-baseline justify-between">
          <h2 className="font-serif text-2xl">Vaqt rejasi</h2>
          <Link to="/calendar" className="text-sm text-gold">
            Taqvim
          </Link>
        </div>
        <DaySchedule date={today} compact />
      </section>
    ),
    habits: (
      <section>
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="font-serif text-2xl">Odatlar</h2>
          {todaysHabits.length > 0 && (
            <span className="text-sm text-dim tabular-nums">
              {todaysHabits.filter((habit) => doneIds.has(habit.id)).length}/{todaysHabits.length}
            </span>
          )}
        </div>
        {todaysHabits.length === 0 ? (
          <p className="text-sm text-dim">{(habits ?? []).length ? "Bugun rejadagi odat yo'q." : "Hali odat yo'q."}</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {todaysHabits.map((habit) => {
              const Icon = habitIcon(habit.icon);
              const active = doneIds.has(habit.id);
              return (
                <button
                  key={habit.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => void toggleHabit(habit.id)}
                  className={cn(
                    "inline-flex min-h-11 items-center gap-2 rounded-full border px-3 text-sm",
                    active ? "border-gold bg-gold text-ink" : "border-line text-text",
                  )}
                >
                  <Icon className="size-4" aria-hidden />
                  {habit.name}
                </button>
              );
            })}
          </div>
        )}
      </section>
    ),
    education: (
      <Link to="/education" className="flex items-center justify-between gap-3 rounded-card border border-line bg-surface p-4">
        <div>
          <p className="text-xs tracking-widest text-gold uppercase">Ta'lim</p>
          <p className="mt-1 text-sm">
            {hours > 0 ? `Bugun ${hours} soat o'qildi` : "Bugun hali o'qish yozilmagan"}
            {cardsDue ? ` · ${cardsDue} ta kartochka takrorlashga tayyor` : ""}
          </p>
        </div>
        <span className="text-sm text-gold">Ochish</span>
      </Link>
    ),
    memory: <TodayMemory />,
    close: (
      <section className="rounded-card border border-line bg-surface p-4">
        {day?.rating ? (
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm text-dim">Kun yopilgan</p>
              <Stars value={day.rating} />
            </div>
            <Button variant="ghost" onClick={openDayEnd}>
              Tahrirlash
            </Button>
          </div>
        ) : (
          <Button full onClick={openDayEnd}>
            Kunni yopish
          </Button>
        )}
        <button
          type="button"
          onClick={() => void navigate({ to: "/journal/$date", params: { date: today } })}
          className="mt-3 min-h-11 w-full text-sm text-gold"
        >
          Kundalikka yozish
        </button>
      </section>
    ),
  };

  return (
    <div>
      <Header
        title="Bugun"
        action={
          <button type="button" aria-label="Bugun sahifasini sozlash" onClick={() => setCustomize(true)} className="grid size-11 place-items-center text-dim">
            <SlidersHorizontal className="size-5" />
          </button>
        }
      />
      <div className="grid gap-5 px-4 pb-6">
        <section>
          <p className="text-sm text-dim">{formatLong(today)}</p>
          <p className="font-serif text-3xl text-text">{greeting(name)}</p>
          <div className="mt-3 flex items-end justify-between gap-3">
            <p className="font-serif text-5xl leading-none text-gold tabular-nums">
              {shown}
              <span className="text-xl text-dim"> / {TOTAL_DAYS}</span>
            </p>
            <p className="pb-1 text-right text-sm text-dim">
              {number <= 0 ? "Boshlanish kuni hali kelmadi" : `${Math.max(TOTAL_DAYS - number, 0)} kun oldinda`}
            </p>
          </div>
          <div className="mt-3">
            <ProgressBar value={pct} label="15 yillik yo'l" />
          </div>
        </section>
        {widgets.filter((widget) => widget.on).map((widget) => (
          <div key={widget.id} className="grid gap-5">
            {sections[widget.id]}
          </div>
        ))}
        <CloudNudge />
      </div>
      <DayEndSheet />
      <TodayWidgetsSheet open={customize} onClose={() => setCustomize(false)} />
    </div>
  );
}
