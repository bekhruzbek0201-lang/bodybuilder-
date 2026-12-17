import { useSyncExternalStore } from "react";

/** Minimal i18n: Uzbek is primary and complete; English covers navigation and core labels. */
export type Lang = "uz" | "en";
const KEY = "15y:lang";
const listeners = new Set<() => void>();

const EN: Record<string, string> = {
  Bugun: "Today",
  Kompas: "Compass",
  Reja: "Plan",
  Kundalik: "Journal",
  Yana: "More",
  "Hayot kompasi": "Life compass",
  "Hayot rejasi": "Life planner",
  "Maqsad va odatlar": "Goals & habits",
  "Hayot kundaligi": "Life journal",
  "Xotiralar kitobi": "Memory book",
  "Hayot tahlili": "Life analytics",
  "Shaxsiy seyf": "Personal vault",
  Modullar: "Modules",
  Qadriyatlar: "Values",
  Qarorlar: "Decisions",
  Qoidalar: "Rules",
  Orzular: "Dreams",
  "Hayot xaritasi": "Life map",
  Taqvim: "Calendar",
  Vazifalar: "Tasks",
  "Haftalik sharh": "Weekly review",
  Maqsadlar: "Goals",
  Odatlar: "Habits",
  "Bilim markazi": "Knowledge",
  Xotiralar: "Memories",
  "Hayot kitobi": "Life book",
  "Hayot yo'li": "Timeline",
  Saboqlar: "Lessons",
  Yutuqlar: "Achievements",
  Statistika: "Analytics",
  Yordamchi: "Assistant",
  Seyf: "Vault",
  Portfel: "Portfolio",
  Sozlamalar: "Settings",
  "Ta'lim": "Education",
  Moliya: "Finance",
  "Jamg'arma": "Savings",
  Salomatlik: "Health",
  Loyihalar: "Projects",
  "Ko'nikmalar": "Skills",
  Odamlar: "Relationships",
  Kitoblar: "Books",
  "G'oyalar": "Ideas",
  Qidirish: "Search",
  "Tez qo'shish": "Quick add",
  "Asosiy tarkibga o'tish": "Skip to content",
};

function read(): Lang {
  try {
    return localStorage.getItem(KEY) === "en" ? "en" : "uz";
  } catch {
    return "uz";
  }
}

export function setLang(lang: Lang) {
  localStorage.setItem(KEY, lang);
  document.documentElement.lang = lang;
  for (const listener of listeners) listener();
}

export function t(text: string, lang: Lang = read()): string {
  return lang === "en" ? (EN[text] ?? text) : text;
}

export function useLang(): Lang {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    read,
    () => "uz",
  );
}

/** Translator bound to the current language (re-renders on change). */
export function useT() {
  const lang = useLang();
  return (text: string) => t(text, lang);
}
