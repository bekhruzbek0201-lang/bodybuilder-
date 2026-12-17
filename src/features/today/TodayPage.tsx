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
  const number = dayNumber(dayOne);
  const pct = progressPct(dayOne);
  const doneIds = new Set((logs ?? []).filter((log) => log.value > 0).map((log) => log.habitId));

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

  return (
    <div>
      <Header title="Bugun" />
      <div className="grid gap-5 px-4 pb-6">
        <section>
          <p className="text-sm text-dim">{formatLong(today)}</p>
          <p className="font-serif text-3xl text-text">{greeting(name)}</p>
          <p className="mt-4 font-serif text-6xl leading-none text-gold tabular-nums">
            {shown}
            <span className="text-2xl text-dim"> / {TOTAL_DAYS}</span>
          </p>
          <p className="mt-1 text-sm text-dim">
            {number <= 0 ? "Boshlanish kuni hali kelmadi" : `${Math.max(TOTAL_DAYS - number, 0)} kun oldinda`}
          </p>
          <div className="mt-3">
            <ProgressBar value={pct} label="15 yillik yo'l" />
          </div>
        </section>
        <TodayPlan />
        <TimeLine
          tasksReady={top.length > 0 && top.every((task) => task.done)}
          habitsReady={(habits ?? []).length > 0 && (habits ?? []).every((habit) => doneIds.has(habit.id))}
          dayClosed={Boolean(day?.rating)}
        />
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
                    <span className="size-4 rounded-full border border-gold" />
                    {task.title}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section>
          <h2 className="mb-2 font-serif text-2xl">Odatlar</h2>
          {(habits ?? []).length === 0 ? (
            <p className="text-sm text-dim">Hali odat yo'q.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {(habits ?? []).map((habit) => {
                const Icon = habitIcon(habit.icon);
                const active = doneIds.has(habit.id);
                return (
                  <button
                    key={habit.id}
                    type="button"
                    onClick={() => void toggleHabit(habit.id)}
                    className={cn(
                      "inline-flex min-h-11 items-center gap-2 rounded-full border px-3 text-sm",
                      active ? "border-gold bg-gold text-ink" : "border-line text-text",
                    )}
                  >
                    <Icon className="size-4" />
                    {habit.name}
                  </button>
                );
              })}
            </div>
          )}
        </section>
        <TodayMemory />
        <CloudNudge />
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
            Jurnalga yozish
          </button>
        </section>
      </div>
      <DayEndSheet />
    </div>
  );
}
