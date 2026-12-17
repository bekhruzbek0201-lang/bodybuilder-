import {
  addDays,
  addMonths,
  addWeeks,
  addYears,
  endOfMonth,
  endOfWeek,
  endOfYear,
  format,
  getISOWeek,
  parseISO,
  startOfMonth,
  startOfWeek,
  startOfYear,
} from "date-fns";
import { uz } from "date-fns/locale";
import type { PeriodKind, PeriodPlan } from "@/lib/life/types";

export const PERIOD_LABEL: Record<PeriodKind, string> = {
  day: "Kun",
  week: "Hafta",
  month: "Oy",
  year: "Yil",
};

export const PERIOD_NEXT_LABEL: Record<PeriodKind, string> = {
  day: "Ertangi kun",
  week: "Keyingi hafta",
  month: "Keyingi oy",
  year: "Keyingi yil",
};

const ISO = "yyyy-MM-dd";

/** Canonical key for the period that contains `date`. */
export function periodKey(kind: PeriodKind, date: Date): string {
  if (kind === "day") return format(date, ISO);
  if (kind === "week") return format(startOfWeek(date, { weekStartsOn: 1 }), ISO);
  if (kind === "month") return format(date, "yyyy-MM");
  return format(date, "yyyy");
}

export function periodId(kind: PeriodKind, key: string): string {
  return `${kind}:${key}`;
}

export function keyToDate(kind: PeriodKind, key: string): Date {
  if (kind === "month") return parseISO(`${key}-01`);
  if (kind === "year") return parseISO(`${key}-01-01`);
  return parseISO(key);
}

export function shiftKey(kind: PeriodKind, key: string, step: number): string {
  const date = keyToDate(kind, key);
  const moved =
    kind === "day"
      ? addDays(date, step)
      : kind === "week"
        ? addWeeks(date, step)
        : kind === "month"
          ? addMonths(date, step)
          : addYears(date, step);
  return periodKey(kind, moved);
}

/** Inclusive ISO day range covered by the period. */
export function periodRange(kind: PeriodKind, key: string): { from: string; to: string } {
  const date = keyToDate(kind, key);
  if (kind === "day") return { from: key, to: key };
  if (kind === "week") {
    return {
      from: format(startOfWeek(date, { weekStartsOn: 1 }), ISO),
      to: format(endOfWeek(date, { weekStartsOn: 1 }), ISO),
    };
  }
  if (kind === "month") {
    return { from: format(startOfMonth(date), ISO), to: format(endOfMonth(date), ISO) };
  }
  return { from: format(startOfYear(date), ISO), to: format(endOfYear(date), ISO) };
}

export function periodTitle(kind: PeriodKind, key: string): string {
  const date = keyToDate(kind, key);
  if (kind === "day") return format(date, "d-MMMM, EEEE", { locale: uz });
  if (kind === "week") {
    const { from, to } = periodRange(kind, key);
    return `${getISOWeek(date)}-hafta · ${format(parseISO(from), "d MMM", { locale: uz })} – ${format(parseISO(to), "d MMM", { locale: uz })}`;
  }
  if (kind === "month") return format(date, "LLLL yyyy", { locale: uz });
  return `${key}-yil`;
}

export function daysInRange(from: string, to: string): string[] {
  const out: string[] = [];
  let cursor = parseISO(from);
  const end = parseISO(to);
  while (cursor <= end) {
    out.push(format(cursor, ISO));
    cursor = addDays(cursor, 1);
  }
  return out;
}

export function blankPeriod(kind: PeriodKind, key: string): PeriodPlan {
  return {
    id: periodId(kind, key),
    kind,
    key,
    focus: "",
    priorities: [],
    wins: "",
    challenges: "",
    lessons: "",
    rating: 0,
    updatedAt: 0,
  };
}

/** Max priorities shown per period — keeps plans honest. */
export const PRIORITY_LIMIT: Record<PeriodKind, number> = {
  day: 3,
  week: 5,
  month: 5,
  year: 7,
};

/** Which goal levels belong to which planning horizon. */
export const PERIOD_GOAL_LEVELS: Record<PeriodKind, string[]> = {
  day: ["day"],
  week: ["week"],
  month: ["month", "quarter"],
  year: ["year", "15y"],
};
