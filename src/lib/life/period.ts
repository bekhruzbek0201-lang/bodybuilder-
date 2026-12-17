import {
  addDays,
  addMonths,
  addQuarters,
  addWeeks,
  addYears,
  endOfMonth,
  endOfQuarter,
  endOfWeek,
  endOfYear,
  format,
  getISOWeek,
  parseISO,
  startOfMonth,
  startOfQuarter,
  startOfWeek,
  startOfYear,
} from "date-fns";
import { uz } from "date-fns/locale";
import type { PeriodKind, PeriodPlan } from "@/lib/life/types";

export const PERIOD_LABEL: Record<PeriodKind, string> = {
  day: "Kun",
  week: "Hafta",
  month: "Oy",
  quarter: "Chorak",
  year: "Yil",
};

export const PERIOD_NEXT_LABEL: Record<PeriodKind, string> = {
  day: "Ertangi kun",
  week: "Keyingi hafta",
  month: "Keyingi oy",
  quarter: "Keyingi chorak",
  year: "Keyingi yil",
};

export const PERIOD_KINDS: PeriodKind[] = ["day", "week", "month", "quarter", "year"];

const ISO = "yyyy-MM-dd";

/** Canonical key for the period that contains `date`. */
export function periodKey(kind: PeriodKind, date: Date): string {
  if (kind === "day") return format(date, ISO);
  if (kind === "week") return format(startOfWeek(date, { weekStartsOn: 1 }), ISO);
  if (kind === "month") return format(date, "yyyy-MM");
  if (kind === "quarter") return `${format(date, "yyyy")}-Q${Math.floor(date.getMonth() / 3) + 1}`;
  return format(date, "yyyy");
}

export function periodId(kind: PeriodKind, key: string): string {
  return `${kind}:${key}`;
}

export function keyToDate(kind: PeriodKind, key: string): Date {
  if (kind === "month") return parseISO(`${key}-01`);
  if (kind === "quarter") {
    const [year, q] = key.split("-Q");
    const month = (Math.min(4, Math.max(1, Number(q) || 1)) - 1) * 3 + 1;
    return parseISO(`${year}-${String(month).padStart(2, "0")}-01`);
  }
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
          : kind === "quarter"
            ? addQuarters(date, step)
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
  if (kind === "quarter") {
    return { from: format(startOfQuarter(date), ISO), to: format(endOfQuarter(date), ISO) };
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
  if (kind === "quarter") {
    const { from, to } = periodRange(kind, key);
    return `${key.slice(6)}-chorak ${key.slice(0, 4)} · ${format(parseISO(from), "LLL", { locale: uz })}–${format(parseISO(to), "LLL", { locale: uz })}`;
  }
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
  quarter: 5,
  year: 7,
};

/** Which goal levels belong to which planning horizon. */
export const PERIOD_GOAL_LEVELS: Record<PeriodKind, string[]> = {
  day: ["day"],
  week: ["week"],
  month: ["month"],
  quarter: ["quarter"],
  year: ["year"],
};

/** Parse a period key from a URL: yyyy, yyyy-Qn, yyyy-MM or yyyy-MM-dd. */
export function isPeriodKeyish(value: string): boolean {
  return /^\d{4}(-Q[1-4]|(-\d{2}){1,2})?$/.test(value);
}
