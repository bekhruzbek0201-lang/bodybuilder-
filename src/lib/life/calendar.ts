import { addDays, differenceInCalendarDays, format, getDaysInMonth, parseISO } from "date-fns";
import type { CalEvent, CollectionItem, EventKind, Goal, Recurrence, Task } from "@/lib/life/types";

export const EVENT_KIND_LABEL: Record<EventKind, string> = {
  event: "Tadbir",
  meeting: "Uchrashuv",
  exam: "Imtihon",
  important: "Muhim sana",
  block: "Vaqt bloki",
};

export const RECURRENCE_LABEL: Record<Recurrence, string> = {
  none: "Takrorlanmaydi",
  daily: "Har kuni",
  weekly: "Har hafta",
  monthly: "Har oy",
  yearly: "Har yili",
};

export const REMIND_OPTIONS: { value: number | null; label: string }[] = [
  { value: null, label: "Eslatmasiz" },
  { value: 0, label: "Boshlanganda" },
  { value: 10, label: "10 daqiqa oldin" },
  { value: 30, label: "30 daqiqa oldin" },
  { value: 60, label: "1 soat oldin" },
  { value: 24 * 60, label: "1 kun oldin" },
];

/**
 * True if a (possibly recurring) event happens on the given local date.
 * Rules: monthly events on the 29th–31st are skipped in shorter months;
 * yearly events on 29 February only occur in leap years. Dates are local
 * calendar dates — no time-zone shifting is applied.
 */
export function occursOn(event: Pick<CalEvent, "date" | "recurrence" | "until">, iso: string): boolean {
  if (iso < event.date) return false;
  if (event.until && iso > event.until) return false;
  if (event.recurrence === "none") return iso === event.date;
  if (event.recurrence === "daily") return true;
  const start = parseISO(event.date);
  const day = parseISO(iso);
  if (event.recurrence === "weekly") return differenceInCalendarDays(day, start) % 7 === 0;
  if (event.recurrence === "monthly") {
    return day.getDate() === start.getDate() && start.getDate() <= getDaysInMonth(day);
  }
  // yearly
  return day.getMonth() === start.getMonth() && day.getDate() === start.getDate();
}

export interface Occurrence {
  event: CalEvent;
  date: string;
}

export function expandEvents(events: CalEvent[], from: string, to: string): Occurrence[] {
  const out: Occurrence[] = [];
  const end = parseISO(to);
  for (const event of events) {
    if (event.date > to) continue;
    if (event.until && event.until < from) continue;
    if (event.recurrence === "none") {
      if (event.date >= from) out.push({ event, date: event.date });
      continue;
    }
    let cursor = parseISO(event.date > from ? event.date : from);
    while (cursor <= end) {
      const iso = format(cursor, "yyyy-MM-dd");
      if (occursOn(event, iso)) out.push({ event, date: iso });
      cursor = addDays(cursor, 1);
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || (a.event.time ?? "").localeCompare(b.event.time ?? ""));
}

export type AgendaKind = EventKind | "task" | "goal" | "birthday";

export interface AgendaItem {
  key: string;
  date: string;
  time: string | null;
  endTime: string | null;
  title: string;
  kind: AgendaKind;
  done: boolean;
  refId: string;
}

export function buildAgenda(input: {
  events: CalEvent[];
  tasks: Task[];
  goals: Goal[];
  people: CollectionItem[];
  from: string;
  to: string;
}): AgendaItem[] {
  const { from, to } = input;
  const items: AgendaItem[] = expandEvents(input.events, from, to).map(({ event, date }) => ({
    key: `e-${event.id}-${date}`,
    date,
    time: event.time,
    endTime: event.endTime,
    title: event.title,
    kind: event.kind,
    done: Boolean(event.done) && event.recurrence === "none",
    refId: event.id,
  }));
  for (const task of input.tasks) {
    if (!task.dueDate || task.dueDate < from || task.dueDate > to) continue;
    items.push({
      key: `t-${task.id}`,
      date: task.dueDate,
      time: task.dueTime ?? null,
      endTime: null,
      title: task.title,
      kind: "task",
      done: task.done,
      refId: task.id,
    });
  }
  for (const goal of input.goals) {
    if (!goal.deadline || goal.deadline < from || goal.deadline > to) continue;
    items.push({
      key: `g-${goal.id}`,
      date: goal.deadline,
      time: null,
      endTime: null,
      title: `Muddat: ${goal.title}`,
      kind: "goal",
      done: goal.status === "done",
      refId: goal.id,
    });
  }
  for (const person of input.people) {
    if (!person.date) continue;
    const birthday: Pick<CalEvent, "date" | "recurrence" | "until"> = {
      date: person.date,
      recurrence: "yearly",
      until: null,
    };
    // Birthdays recur from the birth date onward.
    let cursor = parseISO(from);
    const end = parseISO(to);
    while (cursor <= end) {
      const iso = format(cursor, "yyyy-MM-dd");
      if (occursOn(birthday, iso)) {
        items.push({
          key: `p-${person.id}-${iso}`,
          date: iso,
          time: null,
          endTime: null,
          title: `${person.title} — tug'ilgan kun`,
          kind: "birthday",
          done: false,
          refId: person.id,
        });
      }
      cursor = addDays(cursor, 1);
    }
  }
  return items.sort(
    (a, b) => a.date.localeCompare(b.date) || (a.time ?? "99").localeCompare(b.time ?? "99") || a.title.localeCompare(b.title),
  );
}

/** Minutes between two "HH:MM" strings; 0 if invalid or reversed. */
export function minutesBetween(start: string | null, end: string | null): number {
  if (!start || !end) return 0;
  const [h1, m1] = start.split(":").map(Number);
  const [h2, m2] = end.split(":").map(Number);
  const diff = h2 * 60 + m2 - (h1 * 60 + m1);
  return Number.isFinite(diff) && diff > 0 ? diff : 0;
}

/** Pairs of time blocks that overlap on the same day. */
export function overlaps(items: { time: string | null; endTime: string | null; title: string }[]): [string, string][] {
  const timed = items.filter((item) => item.time && item.endTime).sort((a, b) => a.time!.localeCompare(b.time!));
  const out: [string, string][] = [];
  for (let i = 0; i < timed.length; i += 1) {
    for (let j = i + 1; j < timed.length; j += 1) {
      if (timed[j].time! < timed[i].endTime!) out.push([timed[i].title, timed[j].title]);
    }
  }
  return out;
}

export function blankEvent(date: string, kind: EventKind = "event"): CalEvent {
  const now = Date.now();
  return {
    id: "",
    title: "",
    kind,
    date,
    time: kind === "block" ? "09:00" : null,
    endTime: kind === "block" ? "10:00" : null,
    recurrence: "none",
    until: null,
    remind: null,
    note: "",
    areaId: null,
    createdAt: now,
    updatedAt: now,
  };
}

export function timeZoneName(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "mahalliy";
  } catch {
    return "mahalliy";
  }
}
