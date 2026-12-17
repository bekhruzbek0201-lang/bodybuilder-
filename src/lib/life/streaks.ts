import { addDays, format, parseISO } from "date-fns";
import type { HabitLog } from "@/lib/life/types";
import { todayISO } from "@/lib/life/date";

export function loggedDates(logs: HabitLog[], habitId?: string): Set<string> {
  const set = new Set<string>();
  for (const log of logs) {
    if (habitId && log.habitId !== habitId) continue;
    if (log.value > 0) set.add(log.date);
  }
  return set;
}

export function streakFor(dates: Set<string>, now = new Date()): number {
  const today = todayISO(now);
  const yesterday = format(addDays(now, -1), "yyyy-MM-dd");
  let cursor = dates.has(today) ? today : dates.has(yesterday) ? yesterday : null;
  if (!cursor) return 0;
  let streak = 0;
  while (dates.has(cursor)) {
    streak += 1;
    cursor = format(addDays(parseISO(cursor), -1), "yyyy-MM-dd");
  }
  return streak;
}

export function countInRange(dates: Set<string>, start: string, end: string): number {
  let count = 0;
  for (const date of dates) {
    if (date >= start && date <= end) count += 1;
  }
  return count;
}

/** Weekday index with Monday = 0 … Sunday = 6. */
export function weekdayIndex(iso: string): number {
  return (parseISO(iso).getDay() + 6) % 7;
}

/** Is the habit planned on this date? Habits without fixed weekdays are "any day". */
export function isScheduled(days: number[] | undefined, iso: string): boolean {
  if (!days || days.length === 0) return true;
  return days.includes(weekdayIndex(iso));
}

export interface HabitInsight {
  /** Share of expected check-ins done in the last 30 days (or since creation). */
  consistency: number;
  /** Days considered (≤ 30). */
  window: number;
  /** Consecutive full weeks (before this one) where the weekly target was met. */
  weekStreak: number;
  weekCount: number;
  weekMet: boolean;
  /** A kind sentence; never shaming. */
  message: string;
}

/**
 * Forgiving consistency model: one missed day never resets progress to zero.
 * Expected check-ins = scheduled days (if weekdays fixed) or target/7 per day.
 */
export function habitInsight(
  habit: { target: number; days?: number[]; createdAt: number },
  dates: Set<string>,
  now = new Date(),
): HabitInsight {
  const today = todayISO(now);
  const created = format(new Date(habit.createdAt), "yyyy-MM-dd");
  let expected = 0;
  let done = 0;
  let window = 0;
  for (let index = 0; index < 30; index += 1) {
    const day = format(addDays(now, -index), "yyyy-MM-dd");
    if (day < created) break;
    window += 1;
    const fixed = habit.days && habit.days.length > 0;
    if (fixed) {
      if (isScheduled(habit.days, day)) {
        expected += 1;
        if (dates.has(day)) done += 1;
      }
    } else {
      expected += habit.target / 7;
      if (dates.has(day)) done += 1;
    }
  }
  const consistency = expected > 0 ? Math.min(100, Math.round((done / expected) * 100)) : 0;

  const weekStart = format(startOfWeekMonday(now), "yyyy-MM-dd");
  const weekCount = countInRange(dates, weekStart, today);
  const goal = habit.days && habit.days.length > 0 ? habit.days.length : habit.target;
  const weekMet = weekCount >= goal;

  let weekStreak = 0;
  for (let back = 1; back <= 52; back += 1) {
    const start = addDays(startOfWeekMonday(now), -7 * back);
    const startIso = format(start, "yyyy-MM-dd");
    const endIso = format(addDays(start, 6), "yyyy-MM-dd");
    if (endIso < created) break;
    if (countInRange(dates, startIso, endIso) >= goal) weekStreak += 1;
    else break;
  }

  const yesterday = format(addDays(now, -1), "yyyy-MM-dd");
  let message: string;
  if (window < 3) message = "Yangi boshlanish. Bir necha kundan keyin ko'rsatkichlar paydo bo'ladi.";
  else if (weekMet) message = "Bu haftalik maqsad bajarildi. Qolgan kunlar — bonus.";
  else if (!dates.has(today) && !dates.has(yesterday) && isScheduled(habit.days, yesterday))
    message = "Kecha o'tkazib yuborilgan — bu normal. Muhimi bugun qaytish, bitta kichik qadam kifoya.";
  else if (consistency >= 80) message = "Barqaror ritm. Shunday davom et.";
  else if (consistency >= 50) message = "Yaxshi asos bor. Qiyin kunlarda kichikroq versiyasini qil.";
  else message = "Ritm hali shakllanmoqda. Maqsadni kichraytirish ham to'g'ri qaror.";

  return { consistency, window, weekStreak, weekCount, weekMet, message };
}

function startOfWeekMonday(date: Date): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  const shift = (copy.getDay() + 6) % 7;
  copy.setDate(copy.getDate() - shift);
  return copy;
}
