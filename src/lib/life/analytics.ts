import { db } from "@/lib/life/db";
import { expandEvents, minutesBetween } from "@/lib/life/calendar";
import { daysInRange, periodRange, PERIOD_LABEL, shiftKey } from "@/lib/life/period";
import { isDayWritten } from "@/lib/life/periodStats";
import { progressOf } from "@/lib/life/progress";
import { isScheduled } from "@/lib/life/streaks";
import { todayISO } from "@/lib/life/date";
import type { PeriodKind } from "@/lib/life/types";

/** Minimum data before a number is shown. Below this we say so honestly. */
export const MIN = { ratedDays: 3, habitDays: 7, healthLogs: 3, timedMinutes: 60 } as const;

export interface Answer {
  id: string;
  question: string;
  enough: boolean;
  /** Short answer, or the reason there is not enough data. */
  answer: string;
  rows?: { label: string; value: string; pct?: number }[];
}

export interface Report {
  kind: PeriodKind;
  key: string;
  from: string;
  to: string;
  elapsed: number;
  answers: Answer[];
  /** Per-day rating values (0 = not rated) for the mini chart. */
  ratings: { date: string; rating: number }[];
}

const isoOf = (ms: number) => {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

const fmtH = (minutes: number) => (minutes >= 60 ? `${Math.round(minutes / 6) / 10} soat` : `${minutes} daq`);

export async function buildReport(kind: PeriodKind, key: string): Promise<Report> {
  const { from, to } = periodRange(kind, key);
  const today = todayISO();
  const days = daysInRange(from, to).filter((day) => day <= today);
  const last = days[days.length - 1] ?? from;
  const [tasks, goals, habits, logs, entries, txs, edu, health, events, areas, prevEntries] = await Promise.all([
    db.tasks.toArray(),
    db.goals.toArray(),
    db.habits.filter((habit) => !habit.archived).toArray(),
    db.habitLogs.where("date").between(from, to, true, true).toArray(),
    db.days.where("id").between(from, to, true, true).toArray(),
    db.transactions.where("date").between(from, to, true, true).toArray(),
    db.educationLogs.where("date").between(from, to, true, true).toArray(),
    db.healthLogs.where("date").between(from, to, true, true).toArray(),
    db.events.toArray(),
    db.areas.toArray(),
    (async () => {
      const prev = periodRange(kind, shiftKey(kind, key, -1));
      return db.days.where("id").between(prev.from, prev.to, true, true).toArray();
    })(),
  ]);
  const inRange = (iso: string | null | undefined) => Boolean(iso && iso >= from && iso <= to);
  const doneTasks = tasks.filter((task) => task.done && task.completedAt && inRange(isoOf(task.completedAt)));
  const answers: Answer[] = [];

  // 1. Goals
  const goalHits = new Map<string, number>();
  for (const task of doneTasks) if (task.goalId) goalHits.set(task.goalId, (goalHits.get(task.goalId) ?? 0) + 1);
  const finishedGoals = goals.filter((goal) => goal.status === "done" && goal.completedAt && inRange(isoOf(goal.completedAt)));
  const goalRows = [...goalHits.entries()]
    .map(([id, count]) => ({ goal: goals.find((goal) => goal.id === id), count }))
    .filter((row) => row.goal)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
    .map((row) => ({ label: row.goal!.title, value: `${row.count} vazifa · ${progressOf(row.goal!, goals, tasks)}%`, pct: progressOf(row.goal!, goals, tasks) }));
  answers.push({
    id: "goals",
    question: "Qaysi maqsadlarimga yaqinlashdim?",
    enough: goalRows.length > 0 || finishedGoals.length > 0,
    answer:
      goalRows.length || finishedGoals.length
        ? `${doneTasks.length} ta vazifa bajarildi${finishedGoals.length ? `, ${finishedGoals.length} ta maqsad yakunlandi` : ""}.`
        : doneTasks.length
          ? `${doneTasks.length} ta vazifa bajarildi, lekin ular maqsadga bog'lanmagan — qaysi maqsadga xizmat qilganini aytib bo'lmaydi.`
          : "Bu davrda maqsadga bog'langan bajarilgan vazifa yo'q.",
    rows: [...finishedGoals.map((goal) => ({ label: `✓ ${goal.title}`, value: "yakunlandi", pct: 100 })), ...goalRows],
  });

  // 2. Habits
  const habitRows = habits.map((habit) => {
    const created = isoOf(habit.createdAt);
    const window = days.filter((day) => day >= created);
    const planned = habit.days && habit.days.length ? window.filter((day) => isScheduled(habit.days, day)).length : (window.length * habit.target) / 7;
    const done = logs.filter((log) => log.habitId === habit.id && log.value > 0 && log.date >= created).length;
    return { habit, window: window.length, pct: planned > 0 ? Math.min(100, Math.round((done / planned) * 100)) : 0 };
  });
  const measurable = habitRows.filter((row) => row.window >= MIN.habitDays);
  answers.push({
    id: "habits",
    question: "Qaysi odatlarim barqaror?",
    enough: measurable.length > 0,
    answer: measurable.length
      ? (() => {
          const steady = measurable.filter((row) => row.pct >= 70).map((row) => row.habit.name);
          return steady.length ? `Barqaror: ${steady.join(", ")}.` : "Hozircha hech bir odat 70% dan yuqori emas — maqsadni kichraytirish ham yaxshi qaror.";
        })()
      : habits.length
        ? `Xulosa uchun kamida ${MIN.habitDays} kunlik kuzatuv kerak.`
        : "Odatlar qo'shilmagan.",
    rows: measurable.sort((a, b) => b.pct - a.pct).map((row) => ({ label: row.habit.name, value: `${row.pct}%`, pct: row.pct })),
  });

  // 3. Time
  const occ = expandEvents(events, from, last).filter((item) => item.event.time && item.event.endTime);
  const byArea = new Map<string, number>();
  let timed = 0;
  for (const item of occ) {
    const minutes = minutesBetween(item.event.time, item.event.endTime);
    timed += minutes;
    const name = areas.find((area) => area.id === item.event.areaId)?.name ?? "Sohasiz";
    byArea.set(name, (byArea.get(name) ?? 0) + minutes);
  }
  const studyMinutes = Math.round(edu.reduce((sum, log) => sum + log.hours, 0) * 60);
  if (studyMinutes) byArea.set("O'qish (ta'lim jurnali)", (byArea.get("O'qish (ta'lim jurnali)") ?? 0) + studyMinutes);
  const totalTime = timed + studyMinutes;
  answers.push({
    id: "time",
    question: "Vaqtim qayerga ketdi?",
    enough: totalTime >= MIN.timedMinutes,
    answer:
      totalTime >= MIN.timedMinutes
        ? `Rejalashtirilgan va qayd etilgan vaqt: ${fmtH(totalTime)}.`
        : "Vaqt bloklari yoki o'qish soatlari deyarli yozilmagan. Kun rejasiga vaqt bloklari qo'shsang, bu savolga javob paydo bo'ladi.",
    rows: [...byArea.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([label, minutes]) => ({ label, value: fmtH(minutes), pct: Math.round((minutes / Math.max(1, totalTime)) * 100) })),
  });

  // 4. Mood
  const rated = entries.filter((entry) => entry.rating > 0);
  const prevRated = prevEntries.filter((entry) => entry.rating > 0);
  const avg = rated.length ? rated.reduce((sum, entry) => sum + entry.rating, 0) / rated.length : 0;
  const prevAvg = prevRated.length ? prevRated.reduce((sum, entry) => sum + entry.rating, 0) / prevRated.length : 0;
  const moods = new Map<string, number>();
  for (const entry of entries) if (entry.mood) moods.set(entry.mood, (moods.get(entry.mood) ?? 0) + 1);
  answers.push({
    id: "mood",
    question: "Kunlarim qanday o'tdi?",
    enough: rated.length >= MIN.ratedDays,
    answer:
      rated.length >= MIN.ratedDays
        ? `O'rtacha baho ${avg.toFixed(1)} / 5 (${rated.length} kun).${
            prevRated.length >= MIN.ratedDays ? ` Oldingi ${PERIOD_LABEL[kind].toLowerCase()}: ${prevAvg.toFixed(1)}.` : ""
          }`
        : `Xulosa uchun kamida ${MIN.ratedDays} ta baholangan kun kerak (hozir ${rated.length}).`,
    rows: [...moods.entries()].sort((a, b) => b[1] - a[1]).map(([label, count]) => ({ label, value: `${count} kun` })),
  });

  // 5. Neglected areas
  const activeAreas = areas.filter((area) => !area.archived);
  const touched = new Set<string>();
  for (const task of doneTasks) if (task.areaId) touched.add(task.areaId);
  for (const task of doneTasks) {
    const goal = goals.find((row) => row.id === task.goalId);
    if (goal?.areaId) touched.add(goal.areaId);
  }
  for (const log of logs) {
    const habit = habits.find((row) => row.id === log.habitId);
    if (habit?.areaId && log.value > 0) touched.add(habit.areaId);
  }
  for (const item of occ) if (item.event.areaId) touched.add(item.event.areaId);
  const anyTagged = touched.size > 0;
  answers.push({
    id: "areas",
    question: "Qaysi sohalarga e'tibor yetmayapti?",
    enough: anyTagged,
    answer: anyTagged
      ? (() => {
          const quiet = activeAreas.filter((area) => !touched.has(area.id)).map((area) => area.name);
          return quiet.length ? `Bu davrda harakat bo'lmagan sohalar: ${quiet.join(", ")}.` : "Barcha faol sohalarda harakat bo'ldi.";
        })()
      : "Vazifa, odat yoki maqsadlarga hayot sohasi belgilanmagan — shuning uchun sohalar bo'yicha xulosa yo'q.",
  });

  // 6. Learning
  const learned = entries.filter((entry) => entry.learned.trim()).length;
  answers.push({
    id: "learn",
    question: "Nimalarni o'rgandim?",
    enough: learned > 0 || studyMinutes > 0,
    answer:
      learned || studyMinutes
        ? `${learned} kunda o'rganganingni yozding${studyMinutes ? `, o'qishga ${fmtH(studyMinutes)} ajratding` : ""}.`
        : "Bu davrda o'rganilgan narsa yozilmagan.",
    rows: entries
      .filter((entry) => entry.learned.trim())
      .sort((a, b) => b.id.localeCompare(a.id))
      .slice(0, 4)
      .map((entry) => ({ label: entry.learned.trim().slice(0, 80), value: entry.id.slice(5) })),
  });

  // 7. Money
  const income = txs.filter((tx) => tx.type === "income").reduce((sum, tx) => sum + tx.amount, 0);
  const expense = txs.filter((tx) => tx.type === "expense").reduce((sum, tx) => sum + tx.amount, 0);
  const cats = new Map<string, number>();
  for (const tx of txs) if (tx.type === "expense") cats.set(tx.category, (cats.get(tx.category) ?? 0) + tx.amount);
  const nf = new Intl.NumberFormat("uz-UZ");
  answers.push({
    id: "money",
    question: "Pulim qayerga ketdi?",
    enough: txs.length > 0,
    answer: txs.length ? `Kirim ${nf.format(income)}, chiqim ${nf.format(expense)}, farq ${nf.format(income - expense)}.` : "Bu davrda moliya yozuvi yo'q.",
    rows: [...cats.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([label, amount]) => ({ label, value: nf.format(amount), pct: Math.round((amount / Math.max(1, expense)) * 100) })),
  });

  // 8. Health
  const sleeps = health.filter((log) => log.sleep > 0);
  answers.push({
    id: "health",
    question: "Sog'lig'im va uyqum qanday?",
    enough: sleeps.length >= MIN.healthLogs,
    answer:
      sleeps.length >= MIN.healthLogs
        ? `O'rtacha uyqu ${(sleeps.reduce((sum, log) => sum + log.sleep, 0) / sleeps.length).toFixed(1)} soat, ${health.filter((log) => log.exercise > 0).length} kun jismoniy faollik.`
        : `Xulosa uchun kamida ${MIN.healthLogs} kunlik sog'liq yozuvi kerak (hozir ${sleeps.length}).`,
  });

  // 9. Journal
  const written = entries.filter(isDayWritten).length;
  answers.push({
    id: "journal",
    question: "Kunlarimni qanchalik yozib bordim?",
    enough: days.length > 0,
    answer: days.length ? `${days.length} kundan ${written} tasi yozilgan.` : "Davr hali boshlanmagan.",
    rows: days.length ? [{ label: "Yozilgan kunlar", value: `${written}/${days.length}`, pct: Math.round((written / days.length) * 100) }] : [],
  });

  const map = new Map(entries.map((entry) => [entry.id, entry.rating]));
  return {
    kind,
    key,
    from,
    to,
    elapsed: days.length,
    answers,
    ratings: days.map((date) => ({ date, rating: map.get(date) ?? 0 })),
  };
}
