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
