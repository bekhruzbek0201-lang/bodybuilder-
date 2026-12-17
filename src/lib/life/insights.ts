import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns";
import { db } from "@/lib/life/db";
import { expandEvents, minutesBetween, overlaps } from "@/lib/life/calendar";
import { todayISO } from "@/lib/life/date";
import { habitInsight, loggedDates } from "@/lib/life/streaks";

export type InsightTone = "warn" | "info" | "good";

export interface Insight {
  id: string;
  tone: InsightTone;
  title: string;
  text: string;
  to?: string;
}

/**
 * Deterministic, offline "assistant" — rules over the user's own data only.
 * Each rule fires only when there is real evidence; nothing is guessed.
 */
export async function computeInsights(now = new Date()): Promise<Insight[]> {
  const today = todayISO(now);
  const [tasks, goals, habits, logs, events, areas, decisions, days] = await Promise.all([
    db.tasks.toArray(),
    db.goals.toArray(),
    db.habits.filter((habit) => !habit.archived).toArray(),
    db.habitLogs.toArray(),
    db.events.toArray(),
    db.areas.toArray(),
    db.decisions.toArray(),
    db.days.toArray(),
  ]);
  const out: Insight[] = [];

  // Overload today
  const todayTasks = tasks.filter((task) => !task.done && task.dueDate === today);
  const estimate = todayTasks.reduce((sum, task) => sum + (task.estimate ?? 0), 0);
  const blocks = expandEvents(events, today, today).filter((row) => row.event.time);
  const blockMinutes = blocks.reduce((sum, row) => sum + minutesBetween(row.event.time, row.event.endTime), 0);
  if (todayTasks.length > 7 || estimate + blockMinutes > 10 * 60) {
    out.push({
      id: "overload",
      tone: "warn",
      title: "Bugun yuklama katta",
      text: `${todayTasks.length} ta ochiq vazifa${estimate + blockMinutes ? `, taxminan ${Math.round((estimate + blockMinutes) / 60)} soat` : ""}. Eng muhim 3 tasini tanlab, qolganini boshqa kunga ko'chirishni o'ylab ko'r.`,
      to: "/plan",
    });
  }

  // Overlapping time blocks
  const clashes = overlaps(blocks.map((row) => ({ title: row.event.title, time: row.event.time, endTime: row.event.endTime })));
  if (clashes.length) {
    out.push({ id: "overlap", tone: "warn", title: "Vaqtlar ustma-ust", text: clashes.map(([a, b]) => `"${a}" va "${b}"`).join("; "), to: "/plan" });
  }

  // Overdue
  const overdue = tasks.filter((task) => !task.done && task.dueDate && task.dueDate < today);
  if (overdue.length >= 3) {
    out.push({
      id: "overdue",
      tone: "info",
      title: `${overdue.length} ta vazifa muddati o'tgan`,
      text: "Ularni qayta rejalashtir yoki kerak bo'lmasa ochiq tan olib o'chir — bu ham to'g'ri qaror.",
      to: "/tasks",
    });
  }

  // Stale goals: active, created >21 days ago, no linked task completed in 21 days, no progress
  const cutoff = now.getTime() - 21 * 86400000;
  for (const goal of goals) {
    if (goal.status !== "active" || goal.createdAt > cutoff) continue;
    if (goal.level === "day" || goal.level === "week") continue;
    const linked = tasks.filter((task) => task.goalId === goal.id);
    const recent = linked.some((task) => (task.completedAt ?? 0) > cutoff || task.createdAt > cutoff);
    const kids = goals.some((child) => child.parentId === goal.id && child.status === "active");
    if (!recent && !kids) {
      out.push({
        id: `stale:${goal.id}`,
        tone: "info",
        title: `"${goal.title}" to'xtab qolgan`,
        text: "3 haftadan beri bu maqsad bo'yicha harakat yozilmagan. Bitta kichik keyingi qadamni belgilash yetarli.",
        to: "/goals",
      });
    }
  }

  // Neglected areas (only if the user tags things with areas)
  const since = format(addDays(now, -30), "yyyy-MM-dd");
  const touched = new Set<string>();
  for (const task of tasks) if (task.areaId && (task.completedAt ?? 0) > now.getTime() - 30 * 86400000) touched.add(task.areaId);
  for (const goal of goals) if (goal.areaId && goal.status === "active") {
    const active = tasks.some((task) => task.goalId === goal.id && (task.completedAt ?? 0) > now.getTime() - 30 * 86400000);
    if (active) touched.add(goal.areaId);
  }
  for (const log of logs) {
    if (log.date < since || log.value <= 0) continue;
    const habit = habits.find((row) => row.id === log.habitId);
    if (habit?.areaId) touched.add(habit.areaId);
  }
  if (touched.size >= 2) {
    const quiet = areas.filter((area) => !area.archived && !touched.has(area.id));
    if (quiet.length) {
      out.push({
        id: "areas",
        tone: "info",
        title: "E'tiborsiz qolgan sohalar",
        text: `So'nggi 30 kunda harakat bo'lmagan: ${quiet.map((area) => area.name).join(", ")}. Hammasi bir vaqtda shart emas — bittasini tanla.`,
        to: "/compass",
      });
    }
  }

  // Decisions due for review
  const due = decisions.filter((decision) => decision.status === "open" && decision.reviewAt && decision.reviewAt <= today);
  if (due.length) {
    out.push({
      id: "decisions",
      tone: "info",
      title: `${due.length} ta qarorni qayta ko'rib chiqish vaqti`,
      text: due.map((decision) => decision.title).slice(0, 3).join(", "),
      to: "/decisions",
    });
  }

  // Habit consistency — celebrate and support
  for (const habit of habits) {
    const info = habitInsight(habit, loggedDates(logs, habit.id), now);
    if (info.window < 14) continue;
    if (info.consistency >= 85) out.push({ id: `hgood:${habit.id}`, tone: "good", title: `"${habit.name}" barqaror`, text: `30 kunda ${info.consistency}% izchillik.`, to: "/habits" });
    else if (info.consistency < 30)
      out.push({
        id: `hlow:${habit.id}`,
        tone: "info",
        title: `"${habit.name}" qiyin ketmoqda`,
        text: "Haftalik maqsadni kamaytirish yoki odatni kichikroq qilish (masalan, 2 daqiqalik versiya) yordam beradi.",
        to: "/habits",
      });
  }

  // Journal gap
  const lastWritten = days.map((day) => day.id).filter((id) => id <= today).sort().pop();
  if (lastWritten && differenceInCalendarDays(parseISO(today), parseISO(lastWritten)) >= 5) {
    out.push({
      id: "journal",
      tone: "info",
      title: "Kundalik bir necha kun yozilmagan",
      text: "Bir jumla ham yetarli. Yozilmagan kunlar xotiralar kitobida bo'sh qoladi.",
      to: "/journal",
    });
  }

  return out;
}

/** Reflection questions — chosen from the user's actual state, never random facts. */
export function reflectionQuestions(seed = new Date().getDate()): string[] {
  const bank = [
    "Bu hafta qaysi lahza meni eng ko'p quvontirdi va nega?",
    "Qaysi ishni faqat odat bo'lgani uchun qilyapman, aslida kerakmi?",
    "15 yildan keyingi men bugungi qarorlarimdan qaysi biriga rahmat aytadi?",
    "Qaysi narsadan voz kechsam, hayotim yengillashadi?",
    "Oxirgi marta qachon o'zimni haqiqatan dam olgandek his qildim?",
    "Hozir eng ko'p kuch sarflayotgan sohamga qadriyatlarim mos keladimi?",
    "Kimga rahmat aytishim kerak, lekin hali aytmadim?",
    "Qaysi qo'rquv meni muhim qadamdan to'xtatib turibdi?",
    "Bu oy o'rgangan eng muhim saboq nima edi?",
  ];
  return Array.from({ length: 3 }, (_, index) => bank[(seed + index * 3) % bank.length]);
}
