import type { GoalLevel, GoalStatus, Priority } from "@/lib/life/types";

export const APP_NAME = "15 Yil — Hayot Kitobi";
export const TOTAL_DAYS = 5475;
export const PIN_PREFIX = "15yil:";

export const CHAPTERS: { year: number; age: number; ageLabel: string; title: string }[] = [
  { year: 1, age: 15, ageLabel: "15", title: "Poydevor" },
  { year: 2, age: 16, ageLabel: "16", title: "Birinchi qadam" },
  { year: 3, age: 17, ageLabel: "17", title: "Imtihonlar yili" },
  { year: 4, age: 18, ageLabel: "18", title: "Xorijga yo'l" },
  { year: 5, age: 19, ageLabel: "19", title: "Yangi hayot" },
  { year: 6, age: 20, ageLabel: "20", title: "Ildiz otish" },
  { year: 7, age: 21, ageLabel: "21", title: "Tanlash" },
  { year: 8, age: 22, ageLabel: "22", title: "Bitiruv" },
  { year: 9, age: 23, ageLabel: "23", title: "Birinchi ish" },
  { year: 10, age: 24, ageLabel: "24", title: "Birinchi million" },
  { year: 11, age: 25, ageLabel: "25", title: "Biznes boshlanishi" },
  { year: 12, age: 26, ageLabel: "26", title: "O'sish" },
  { year: 13, age: 27, ageLabel: "27", title: "Kengayish" },
  { year: 14, age: 28, ageLabel: "28", title: "Barqarorlik" },
  { year: 15, age: 29, ageLabel: "29–30", title: "Meros" },
];

export const PHASES = [
  { id: "foundation", from: 15, to: 17, title: "Poydevor", note: "Maktab, odat va ichki tartib" },
  { id: "abroad", from: 18, to: 22, title: "Xorijda o'qish", note: "Til, universitet, yangi muhit" },
  { id: "career", from: 23, to: 26, title: "Kasb va birinchi biznes", note: "Ish, daromad, birinchi tajriba" },
  { id: "growth", from: 27, to: 30, title: "O'sish", note: "Kengayish, barqarorlik, meros" },
];

export const LEVELS: { id: GoalLevel; label: string }[] = [
  { id: "15y", label: "15 yil" },
  { id: "year", label: "Yil" },
  { id: "quarter", label: "Chorak" },
  { id: "month", label: "Oy" },
  { id: "week", label: "Hafta" },
  { id: "day", label: "Kun" },
];

export const STATUS_LABEL: Record<GoalStatus, string> = {
  active: "Faol",
  done: "Bajarilgan",
  paused: "Pauza",
};

export const PRIORITY_LABEL: Record<Priority, string> = {
  1: "Past",
  2: "Oddiy",
  3: "Muhim",
  4: "Shoshilinch",
};

export const MOODS = ["Xursand", "Tinch", "Ilhom", "Charchagan", "Xavotir", "G'amgin"];

export const EXPENSE_CATEGORIES = [
  "Oziq-ovqat",
  "Transport",
  "Ta'lim",
  "Salomatlik",
  "Kiyim",
  "Oila",
  "O'yin-kulgi",
  "Boshqa",
];

export const INCOME_CATEGORIES = ["Ish", "Stipendiya", "Sovg'a", "Boshqa"];

export const HABIT_COLORS = ["#D4AF37", "#E8C86A", "#46A758", "#7C9CBF", "#C4A484", "#E5484D"];

export const TABLE_NAMES = [
  "tasks",
  "habits",
  "habitLogs",
  "days",
  "goals",
  "bookChapters",
  "timeCapsules",
  "transactions",
  "wallets",
  "flashcards",
  "healthLogs",
  "educationLogs",
  "settings",
  "meta",
  "periods",
  "items",
  "areas",
  "compass",
  "decisions",
  "events",
  "notes",
] as const;

/** Tables added after v1 backups — missing in old files is fine. */
export const OPTIONAL_TABLES: readonly string[] = ["periods", "items", "areas", "compass", "decisions", "events", "notes"];

export const DEFAULT_AREAS: { id: string; name: string; icon: string; color: string }[] = [
  { id: "area-education", name: "Ta'lim va bilim", icon: "book", color: "#7C9CBF" },
  { id: "area-career", name: "Kasb va kelajak", icon: "briefcase", color: "#D4AF37" },
  { id: "area-health", name: "Sog'liq va jismoniy rivojlanish", icon: "dumbbell", color: "#46A758" },
  { id: "area-finance", name: "Moliya", icon: "wallet", color: "#C4A484" },
  { id: "area-family", name: "Oila va munosabatlar", icon: "heart", color: "#E58A8A" },
  { id: "area-growth", name: "Shaxsiy rivojlanish", icon: "sprout", color: "#9C8ADE" },
  { id: "area-creative", name: "Ijod va loyihalar", icon: "sparkles", color: "#E8C86A" },
  { id: "area-balance", name: "Dam olish va muvozanat", icon: "sun", color: "#6FB7B7" },
];

export type TableName = (typeof TABLE_NAMES)[number];
