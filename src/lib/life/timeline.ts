import { db } from "@/lib/life/db";
import { snippet } from "@/lib/life/memories";
import { PERIOD_LABEL } from "@/lib/life/period";

export type TimelineKind = "day" | "achievement" | "goal" | "decision" | "event" | "capsule";

export interface TimelineItem {
  id: string;
  kind: TimelineKind;
  date: string;
  title: string;
  text: string;
  photo?: string;
  to: string;
  params?: Record<string, string>;
}

export interface Lesson {
  id: string;
  date: string;
  source: string;
  text: string;
  to: string;
  params?: Record<string, string>;
}

const iso = (ms: number) => {
  const date = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

/** Built only from the user's real records — nothing is invented. */
export async function loadTimeline(): Promise<TimelineItem[]> {
  const [days, items, goals, decisions, events, capsules] = await Promise.all([
    db.days.toArray(),
    db.items.where("kind").equals("achievements").toArray(),
    db.goals.where("status").equals("done").toArray(),
    db.decisions.toArray(),
    db.events.where("kind").equals("important").toArray(),
    db.timeCapsules.toArray(),
  ]);
  const out: TimelineItem[] = [];
  for (const day of days) {
    if (!day.memorable && day.photos.length === 0 && day.rating < 5 && !(day.events ?? "").trim()) continue;
    out.push({
      id: `day:${day.id}`,
      kind: "day",
      date: day.id,
      title: day.memorable ? "Esda qolarli kun" : day.photos.length ? "Rasmli kun" : day.rating >= 5 ? "Ajoyib kun" : "Muhim voqea",
      text: (day.events ?? "").trim() || snippet(day, 160),
      photo: day.photos[0],
      to: "/journal/$date",
      params: { date: day.id },
    });
  }
  for (const item of items) {
    out.push({ id: `ach:${item.id}`, kind: "achievement", date: item.date ?? iso(item.createdAt), title: item.title, text: item.note, to: "/achievements" });
  }
  for (const goal of goals) {
    out.push({
      id: `goal:${goal.id}`,
      kind: "goal",
      date: iso(goal.completedAt ?? goal.createdAt),
      title: goal.title,
      text: goal.lessons || goal.expected || goal.description,
      to: "/goals",
    });
  }
  for (const decision of decisions) {
    out.push({ id: `dec:${decision.id}`, kind: "decision", date: decision.date, title: decision.title, text: decision.reason, to: "/decisions" });
  }
  for (const event of events) {
    out.push({ id: `ev:${event.id}`, kind: "event", date: event.date, title: event.title, text: event.note, to: "/calendar" });
  }
  for (const capsule of capsules) {
    out.push({
      id: `cap:${capsule.id}`,
      kind: "capsule",
      date: iso(capsule.createdAt),
      title: `Vaqt kapsulasi: ${capsule.title}`,
      text: capsule.opened ? capsule.content.slice(0, 160) : `${capsule.openAt} da ochiladi`,
      to: "/book",
    });
  }
  return out.filter((item) => /^\d{4}-\d{2}-\d{2}$/.test(item.date)).sort((a, b) => b.date.localeCompare(a.date));
}

/** Every lesson the user wrote down, wherever they wrote it. */
export async function loadLessons(): Promise<Lesson[]> {
  const [days, goals, decisions, periods] = await Promise.all([
    db.days.toArray(),
    db.goals.toArray(),
    db.decisions.toArray(),
    db.periods.toArray(),
  ]);
  const out: Lesson[] = [];
  for (const day of days) {
    if (day.learned.trim()) out.push({ id: `l:${day.id}`, date: day.id, source: "Kundalik · o'rgandim", text: day.learned.trim(), to: "/journal/$date", params: { date: day.id } });
    if ((day.challenges ?? "").trim())
      out.push({ id: `c:${day.id}`, date: day.id, source: "Kundalik · qiyinchilik", text: (day.challenges ?? "").trim(), to: "/journal/$date", params: { date: day.id } });
  }
  for (const goal of goals) {
    if ((goal.lessons ?? "").trim()) out.push({ id: `g:${goal.id}`, date: iso(goal.completedAt ?? goal.createdAt), source: `Maqsad · ${goal.title}`, text: (goal.lessons ?? "").trim(), to: "/goals" });
  }
  for (const decision of decisions) {
    if (decision.lesson.trim()) out.push({ id: `d:${decision.id}`, date: decision.date, source: `Qaror · ${decision.title}`, text: decision.lesson.trim(), to: "/decisions" });
  }
  for (const period of periods) {
    if (period.lessons.trim())
      out.push({
        id: `p:${period.id}`,
        date: iso(period.updatedAt),
        source: `${PERIOD_LABEL[period.kind]} xulosasi · ${period.key}`,
        text: period.lessons.trim(),
        to: "/plan",
      });
  }
  return out.sort((a, b) => b.date.localeCompare(a.date));
}
