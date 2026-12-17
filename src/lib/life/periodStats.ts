import { db } from "@/lib/life/db";
import { daysInRange, periodRange } from "@/lib/life/period";
import { todayISO } from "@/lib/life/date";
import type { DayEntry, PeriodKind } from "@/lib/life/types";

export interface PeriodStats {
  from: string;
  to: string;
  days: string[];
  elapsedDays: number;
  tasksDone: number;
  tasksOpen: number;
  habitPct: number;
  writtenDays: number;
  avgRating: number;
  income: number;
  expense: number;
  studyHours: number;
  dayMap: Record<string, DayEntry>;
  habitDoneByDay: Record<string, number>;
  habitCount: number;
}

function isoOf(ts: number): string {
  const d = new Date(ts);
  const m = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

function written(day: DayEntry): boolean {
  return Boolean(
    day.rating || day.mood || day.gratitude || day.learned || day.journal || day.photos?.length,
  );
}

export async function loadPeriodStats(kind: PeriodKind, key: string): Promise<PeriodStats> {
  const { from, to } = periodRange(kind, key);
  const days = daysInRange(from, to);
  const today = todayISO();
  const elapsed = days.filter((day) => day <= today);

  const [tasks, habits, logs, entries, txs, edu] = await Promise.all([
    db.tasks.toArray(),
    db.habits.filter((habit) => !habit.archived).toArray(),
    db.habitLogs.where("date").between(from, to, true, true).toArray(),
    db.days.where("id").between(from, to, true, true).toArray(),
    db.transactions.where("date").between(from, to, true, true).toArray(),
    db.educationLogs.where("date").between(from, to, true, true).toArray(),
  ]);

  const tasksDone = tasks.filter((task) => {
    if (!task.done || !task.completedAt) return false;
    const iso = isoOf(task.completedAt);
    return iso >= from && iso <= to;
  }).length;
  const tasksOpen = tasks.filter(
    (task) => !task.done && task.dueDate !== null && task.dueDate >= from && task.dueDate <= to,
  ).length;

  const habitDoneByDay: Record<string, number> = {};
  for (const log of logs) {
    if (log.value > 0) habitDoneByDay[log.date] = (habitDoneByDay[log.date] ?? 0) + 1;
  }
  const possible = habits.length * elapsed.length;
  const doneCount = elapsed.reduce((sum, day) => sum + Math.min(habitDoneByDay[day] ?? 0, habits.length), 0);

  const dayMap: Record<string, DayEntry> = {};
  for (const entry of entries) dayMap[entry.id] = entry;
  const writtenList = entries.filter(written);
  const rated = entries.filter((entry) => entry.rating > 0);

  return {
    from,
    to,
    days,
    elapsedDays: elapsed.length,
    tasksDone,
    tasksOpen,
    habitPct: possible ? Math.round((doneCount / possible) * 100) : 0,
    writtenDays: writtenList.length,
    avgRating: rated.length
      ? Math.round((rated.reduce((sum, entry) => sum + entry.rating, 0) / rated.length) * 10) / 10
      : 0,
    income: txs.filter((tx) => tx.type === "income").reduce((sum, tx) => sum + tx.amount, 0),
    expense: txs.filter((tx) => tx.type === "expense").reduce((sum, tx) => sum + tx.amount, 0),
    studyHours: Math.round(edu.reduce((sum, log) => sum + log.hours, 0) * 10) / 10,
    dayMap,
    habitDoneByDay,
    habitCount: habits.length,
  };
}

export { written as isDayWritten };
