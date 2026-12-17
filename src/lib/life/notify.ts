import { db } from "@/lib/life/db";
import { expandEvents } from "@/lib/life/calendar";
import { todayISO } from "@/lib/life/date";
import { isScheduled } from "@/lib/life/streaks";

/**
 * Gentle, user-controlled reminders. Honest limitation: a web app can only
 * notify while it is open or recently backgrounded — there is no push server.
 */

const KEY = "15y:notify";
const SENT = "15y:notified";

export interface NotifySettings {
  enabled: boolean;
  events: boolean;
  morning: string | null;
  evening: string | null;
  habits: boolean;
  weekly: boolean;
  quietFrom: string;
  quietTo: string;
  cap: number;
}

export const DEFAULT_NOTIFY: NotifySettings = {
  enabled: false,
  events: true,
  morning: "08:00",
  evening: "21:30",
  habits: true,
  weekly: true,
  quietFrom: "23:00",
  quietTo: "07:00",
  cap: 6,
};

export function loadNotify(): NotifySettings {
  try {
    return { ...DEFAULT_NOTIFY, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<NotifySettings>) };
  } catch {
    return DEFAULT_NOTIFY;
  }
}

export function saveNotify(next: NotifySettings) {
  localStorage.setItem(KEY, JSON.stringify(next));
}

export function notifySupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + (m || 0);
};

export function inQuietHours(settings: NotifySettings, now = new Date()): boolean {
  const minutes = now.getHours() * 60 + now.getMinutes();
  const from = toMin(settings.quietFrom);
  const to = toMin(settings.quietTo);
  return from <= to ? minutes >= from && minutes < to : minutes >= from || minutes < to;
}

function sentMap(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(SENT) ?? "{}") as Record<string, number>;
  } catch {
    return {};
  }
}

function markSent(key: string) {
  const map = sentMap();
  const cutoff = Date.now() - 3 * 86400000;
  for (const [k, ts] of Object.entries(map)) if (ts < cutoff) delete map[k];
  map[key] = Date.now();
  localStorage.setItem(SENT, JSON.stringify(map));
}

function sentToday(): number {
  const today = todayISO();
  return Object.keys(sentMap()).filter((key) => key.includes(today)).length;
}

async function show(title: string, body: string, url = "/") {
  const options: NotificationOptions = { body, icon: "/icons/icon-192.png", badge: "/icons/icon-192.png", data: { url }, tag: url };
  const registration = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
  if (registration) await registration.showNotification(title, options);
  else new Notification(title, options);
}

/** Within [at, at+window) minutes of the given HH:MM today. */
function due(hhmm: string | null, now: Date, windowMin = 30): boolean {
  if (!hhmm) return false;
  const minutes = now.getHours() * 60 + now.getMinutes();
  const at = toMin(hhmm);
  return minutes >= at && minutes < at + windowMin;
}

interface Candidate {
  key: string;
  title: string;
  body: string;
  url: string;
}

export async function collectDue(settings: NotifySettings, now = new Date()): Promise<Candidate[]> {
  const today = todayISO(now);
  const minutes = now.getHours() * 60 + now.getMinutes();
  const out: Candidate[] = [];

  if (settings.events) {
    const events = await db.events.toArray();
    for (const row of expandEvents(events, today, today)) {
      const event = row.event;
      if (event.remind === null || event.remind === undefined) continue;
      const start = event.time ? toMin(event.time) : 9 * 60;
      const fireAt = start - event.remind;
      if (minutes >= fireAt && minutes < start + 5) {
        out.push({
          key: `ev:${event.id}:${today}`,
          title: event.title,
          body: event.time ? `${event.time} da boshlanadi` : "Bugun",
          url: "/calendar",
        });
      }
    }
  }

  if (due(settings.morning, now)) {
    const [tasks, events] = await Promise.all([db.tasks.filter((task) => !task.done && task.dueDate === today).count(), db.events.toArray()]);
    const count = expandEvents(events, today, today).length;
    out.push({
      key: `morning:${today}`,
      title: "Xayrli tong",
      body: tasks || count ? `Bugun ${tasks} ta vazifa va ${count} ta voqea. Kunning asosiy maqsadini belgila.` : "Bugungi asosiy maqsadni belgilash uchun bir daqiqa ajrat.",
      url: "/",
    });
  }

  if (settings.habits) {
    const [habits, logs] = await Promise.all([db.habits.filter((habit) => !habit.archived && Boolean(habit.remindAt)).toArray(), db.habitLogs.where("date").equals(today).toArray()]);
    const done = new Set(logs.filter((log) => log.value > 0).map((log) => log.habitId));
    for (const habit of habits) {
      if (done.has(habit.id) || !isScheduled(habit.days, today)) continue;
      if (due(habit.remindAt ?? null, now, 60)) out.push({ key: `habit:${habit.id}:${today}`, title: habit.name, body: "Kichik qadam ham hisobga kiradi.", url: "/habits" });
    }
  }

  if (due(settings.evening, now, 60)) {
    const day = await db.days.get(today);
    const written = Boolean(day && (day.journal || day.gratitude || day.learned || day.rating));
    if (!written) out.push({ key: `evening:${today}`, title: "Kunni yopish", body: "Bugun qanday o'tdi? Bir jumla ham yetarli.", url: `/journal/${today}` });
  }

  if (settings.weekly && now.getDay() === 0 && due("19:00", now, 120)) {
    out.push({ key: `weekly:${today}`, title: "Haftalik ko'rib chiqish", body: "Hafta qanday o'tdi va keyingi haftaning fokusi nima?", url: "/plan?tab=week" });
  }
  return out;
}

export async function tick(now = new Date()): Promise<number> {
  const settings = loadNotify();
  if (!settings.enabled || !notifySupported() || Notification.permission !== "granted") return 0;
  if (inQuietHours(settings, now)) return 0;
  const sent = sentMap();
  let budget = settings.cap - sentToday();
  let count = 0;
  for (const item of await collectDue(settings, now)) {
    if (budget <= 0) break;
    if (sent[item.key]) continue;
    markSent(item.key);
    await show(item.title, item.body, item.url).catch(() => undefined);
    budget -= 1;
    count += 1;
  }
  return count;
}

export function startNotifier(): () => void {
  const run = () => void tick().catch(() => undefined);
  run();
  const timer = window.setInterval(run, 60_000);
  const onVisible = () => document.visibilityState === "visible" && run();
  document.addEventListener("visibilitychange", onVisible);
  return () => {
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", onVisible);
  };
}
