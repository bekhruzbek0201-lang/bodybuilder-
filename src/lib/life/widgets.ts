import { useSyncExternalStore } from "react";

export const TODAY_WIDGETS = [
  { id: "focus", label: "Asosiy maqsad va reja" },
  { id: "top3", label: "Eng muhim 3 ta ish" },
  { id: "schedule", label: "Vaqt rejasi va eslatmalar" },
  { id: "habits", label: "Odatlar" },
  { id: "education", label: "Ta'lim" },
  { id: "memory", label: "Bugungi xotira" },
  { id: "close", label: "Kunni yopish" },
] as const;

export type WidgetId = (typeof TODAY_WIDGETS)[number]["id"];
export interface WidgetPref {
  id: WidgetId;
  on: boolean;
}

const KEY = "15y:today-widgets";
const listeners = new Set<() => void>();
let cache: WidgetPref[] | null = null;

function read(): WidgetPref[] {
  if (cache) return cache;
  let saved: WidgetPref[] = [];
  try {
    saved = JSON.parse(localStorage.getItem(KEY) ?? "[]") as WidgetPref[];
  } catch {
    saved = [];
  }
  const known = new Set(TODAY_WIDGETS.map((widget) => widget.id as string));
  const kept = saved.filter((row) => known.has(row.id));
  for (const widget of TODAY_WIDGETS) if (!kept.some((row) => row.id === widget.id)) kept.push({ id: widget.id, on: true });
  cache = kept;
  return kept;
}

export function saveWidgets(next: WidgetPref[]) {
  cache = next;
  localStorage.setItem(KEY, JSON.stringify(next));
  for (const listener of listeners) listener();
}

export function useWidgets(): WidgetPref[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    read,
    read,
  );
}
