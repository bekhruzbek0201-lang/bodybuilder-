import { addISO } from "@/lib/life/date";
import { isDayWritten } from "@/lib/life/periodStats";
import type { DayEntry } from "@/lib/life/types";

export interface MemoryHit {
  label: string;
  entry: DayEntry;
}

export const LOOKBACKS: { days: number; label: string }[] = [
  { days: 7, label: "Bir hafta oldin" },
  { days: 30, label: "Bir oy oldin" },
  { days: 100, label: "100 kun oldin" },
  { days: 182, label: "Yarim yil oldin" },
];

export function snippet(entry: DayEntry, max = 140): string {
  const text = [entry.journal, entry.gratitude, entry.learned, entry.tomorrowTop]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(" · ");
  if (!text) return entry.mood ? `Kayfiyat: ${entry.mood}` : "Faqat baho qo'yilgan kun";
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

/** Same calendar day in previous years, newest first. */
export function onThisDay(entries: DayEntry[], today: string): MemoryHit[] {
  const md = today.slice(5);
  return entries
    .filter((entry) => entry.id < today && entry.id.slice(5) === md && isDayWritten(entry))
    .sort((a, b) => b.id.localeCompare(a.id))
    .map((entry) => {
      const years = Number(today.slice(0, 4)) - Number(entry.id.slice(0, 4));
      return { label: `${years} yil oldin shu kuni`, entry };
    });
}

export function lookbacks(entries: DayEntry[], today: string): MemoryHit[] {
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  const hits: MemoryHit[] = [];
  for (const back of LOOKBACKS) {
    const entry = byId.get(addISO(today, -back.days));
    if (entry && isDayWritten(entry)) hits.push({ label: back.label, entry });
  }
  return hits;
}

/** The single best memory to surface on the Today page. */
export function featuredMemory(entries: DayEntry[], today: string): MemoryHit | null {
  return onThisDay(entries, today)[0] ?? lookbacks(entries, today)[0] ?? null;
}
