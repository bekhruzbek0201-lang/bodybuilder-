import { format, subDays } from "date-fns";
import { db } from "@/lib/life/db";
import { todayISO } from "@/lib/life/date";
import { LEVELS } from "@/lib/life/constants";

export type AiCategory = "compass" | "goals" | "tasks" | "habits" | "journal" | "calendar" | "finance" | "health";

export const AI_CATEGORIES: { id: AiCategory; label: string; hint: string; sensitive?: boolean }[] = [
  { id: "compass", label: "Kompas", hint: "qadriyatlar, ustuvorliklar, sohalar" },
  { id: "goals", label: "Maqsadlar", hint: "nomi, darajasi, muddati, holati" },
  { id: "tasks", label: "Vazifalar", hint: "ochiq va yaqinda bajarilgan" },
  { id: "habits", label: "Odatlar", hint: "nomi va so'nggi 14 kun belgilari" },
  { id: "calendar", label: "Kalendar", hint: "kelasi 7 kun voqealari" },
  { id: "journal", label: "Kundalik", hint: "so'nggi 14 kun yozuvlari", sensitive: true },
  { id: "finance", label: "Moliya", hint: "so'nggi 30 kun kirim-chiqim jami", sensitive: true },
  { id: "health", label: "Sog'liq", hint: "so'nggi 14 kun uyqu va faollik", sensitive: true },
];

const KEY = "15y:ai-consent";

export interface AiConsent {
  enabled: boolean;
  cats: Record<AiCategory, boolean>;
}

export function loadConsent(): AiConsent {
  const empty: AiConsent = {
    enabled: false,
    cats: { compass: false, goals: false, tasks: false, habits: false, journal: false, calendar: false, finance: false, health: false },
  };
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<AiConsent>;
    return { enabled: Boolean(parsed.enabled), cats: { ...empty.cats, ...(parsed.cats ?? {}) } };
  } catch {
    return empty;
  }
}

export function saveConsent(consent: AiConsent) {
  localStorage.setItem(KEY, JSON.stringify(consent));
}

const clip = (text: string, max = 280) => (text.length > max ? `${text.slice(0, max)}…` : text);

/** Builds plain text from ONLY the allowed categories. The user sees this exact text before sending. */
export async function buildContext(cats: Record<AiCategory, boolean>): Promise<string> {
  const today = todayISO();
  const parts: string[] = [`Bugun: ${today}`];
  if (cats.compass) {
    const [compass, areas] = await Promise.all([db.compass.toArray(), db.areas.toArray()]);
    const by = (kind: string) => compass.filter((row) => row.kind === kind).sort((a, b) => a.order - b.order);
    const values = by("value").map((row) => row.title);
    const priorities = by("priority").map((row) => row.title);
    const future = compass.find((row) => row.kind === "futureSelf")?.note;
    parts.push(
      `## Kompas\nQadriyatlar: ${values.join(", ") || "yo'q"}\nUstuvorliklar: ${priorities.join(", ") || "yo'q"}${future ? `\nKelajakdagi men: ${clip(future, 500)}` : ""}\nSohalar: ${areas
        .filter((area) => !area.archived)
        .map((area) => `${area.name}${area.goal ? ` (maqsad: ${clip(area.goal, 80)})` : ""}`)
        .join("; ")}`,
    );
  }
  if (cats.goals) {
    const goals = await db.goals.filter((goal) => goal.status !== "done").toArray();
    parts.push(
      `## Faol maqsadlar\n${
        goals
          .slice(0, 30)
          .map((goal) => `- [${LEVELS.find((level) => level.id === goal.level)?.label}] ${goal.title}${goal.deadline ? `, muddat ${goal.deadline}` : ""}, ${goal.progress}%${goal.why ? `; sabab: ${clip(goal.why, 120)}` : ""}`)
          .join("\n") || "yo'q"
      }`,
    );
  }
  if (cats.tasks) {
    const tasks = await db.tasks.toArray();
    const open = tasks.filter((task) => !task.done).slice(0, 40);
    const week = Date.now() - 7 * 86400000;
    const done = tasks.filter((task) => task.done && (task.completedAt ?? 0) > week).slice(0, 20);
    parts.push(
      `## Ochiq vazifalar\n${open.map((task) => `- ${task.title}${task.dueDate ? ` (${task.dueDate}${task.dueTime ? ` ${task.dueTime}` : ""})` : ""}${task.estimate ? `, ~${task.estimate} daq` : ""}, muhimlik ${task.priority}`).join("\n") || "yo'q"}\n## So'nggi 7 kunda bajarilgan\n${done.map((task) => `- ${task.title}`).join("\n") || "yo'q"}`,
    );
  }
  if (cats.habits) {
    const from = format(subDays(new Date(), 13), "yyyy-MM-dd");
    const [habits, logs] = await Promise.all([db.habits.filter((habit) => !habit.archived).toArray(), db.habitLogs.where("date").aboveOrEqual(from).toArray()]);
    parts.push(
      `## Odatlar (so'nggi 14 kun)\n${habits.map((habit) => `- ${habit.name}: ${logs.filter((log) => log.habitId === habit.id && log.value > 0).length}/14 kun, haftalik maqsad ${habit.target}`).join("\n") || "yo'q"}`,
    );
  }
  if (cats.calendar) {
    const to = format(new Date(Date.now() + 7 * 86400000), "yyyy-MM-dd");
    const events = await db.events.toArray();
    const { expandEvents } = await import("@/lib/life/calendar");
    const list = expandEvents(events, today, to).slice(0, 40);
    parts.push(`## Kelasi 7 kun\n${list.map((row) => `- ${row.date}${row.event.time ? ` ${row.event.time}-${row.event.endTime ?? ""}` : ""}: ${row.event.title}`).join("\n") || "yo'q"}`);
  }
  if (cats.journal) {
    const from = format(subDays(new Date(), 13), "yyyy-MM-dd");
    const days = await db.days.where("id").aboveOrEqual(from).toArray();
    parts.push(
      `## Kundalik (so'nggi 14 kun)\n${
        days
          .sort((a, b) => a.id.localeCompare(b.id))
          .map((day) =>
            [
              `${day.id}: baho ${day.rating || "-"}, kayfiyat ${day.mood || "-"}`,
              day.journal && `fikr: ${clip(day.journal)}`,
              day.gratitude && `minnatdorlik: ${clip(day.gratitude, 140)}`,
              day.learned && `o'rgandim: ${clip(day.learned, 140)}`,
              day.challenges && `qiyinchilik: ${clip(day.challenges, 140)}`,
            ]
              .filter(Boolean)
              .join("; "),
          )
          .join("\n") || "yo'q"
      }`,
    );
  }
  if (cats.finance) {
    const from = format(subDays(new Date(), 29), "yyyy-MM-dd");
    const txs = await db.transactions.where("date").aboveOrEqual(from).toArray();
    const cats2 = new Map<string, number>();
    for (const tx of txs) if (tx.type === "expense") cats2.set(tx.category, (cats2.get(tx.category) ?? 0) + tx.amount);
    const income = txs.filter((tx) => tx.type === "income").reduce((sum, tx) => sum + tx.amount, 0);
    const expense = txs.filter((tx) => tx.type === "expense").reduce((sum, tx) => sum + tx.amount, 0);
    parts.push(`## Moliya (30 kun, jami)\nKirim ${income}, chiqim ${expense}\nToifalar: ${[...cats2.entries()].map(([name, sum]) => `${name} ${sum}`).join(", ") || "yo'q"}`);
  }
  if (cats.health) {
    const from = format(subDays(new Date(), 13), "yyyy-MM-dd");
    const logs = await db.healthLogs.where("date").aboveOrEqual(from).toArray();
    parts.push(`## Sog'liq (14 kun)\n${logs.map((log) => `${log.date}: uyqu ${log.sleep} soat, mashq ${log.exercise} daq, suv ${log.water}`).join("\n") || "yo'q"}`);
  }
  return parts.join("\n\n");
}
