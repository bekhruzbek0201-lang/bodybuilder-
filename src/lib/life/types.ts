export type Priority = 1 | 2 | 3 | 4;
export type GoalLevel = "15y" | "year" | "quarter" | "month" | "week" | "day";
export type GoalStatus = "active" | "done" | "paused";
export type TxType = "income" | "expense";
export type ThemeName = "dark" | "ivory";

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface Task {
  id: string;
  title: string;
  note: string;
  done: boolean;
  priority: Priority;
  dueDate: string | null;
  goalId: string | null;
  createdAt: number;
  completedAt: number | null;
  subtasks: Subtask[];
}

export interface Habit {
  id: string;
  name: string;
  icon: string;
  color: string;
  target: number;
  goalId: string | null;
  createdAt: number;
  archived: boolean;
}

export interface HabitLog {
  id: string;
  habitId: string;
  date: string;
  value: number;
  note: string;
}

export interface DayEntry {
  id: string;
  rating: number;
  mood: string;
  gratitude: string;
  learned: string;
  tomorrowTop: string;
  journal: string;
  photos: string[];
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  level: GoalLevel;
  parentId: string | null;
  deadline: string | null;
  progress: number;
  status: GoalStatus;
  createdAt: number;
}

export type BookBlock =
  | { id: string; type: "text"; text: string }
  | { id: string; type: "image"; src: string; caption: string }
  | { id: string; type: "quote"; text: string; by: string }
  | { id: string; type: "letter"; text: string }
  | { id: string; type: "capsule"; capsuleId: string };

export interface BookChapter {
  id: string;
  year: number;
  title: string;
  blocks: BookBlock[];
  lastEdited: number;
}

export interface TimeCapsule {
  id: string;
  title: string;
  content: string;
  openAt: string;
  createdAt: number;
  opened: boolean;
}

export interface Transaction {
  id: string;
  type: TxType;
  amount: number;
  category: string;
  wallet: string;
  date: string;
  note: string;
}

export interface Wallet {
  id: string;
  name: string;
  balance: number;
  currency: string;
  color: string;
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  deck: string;
  ease: number;
  interval: number;
  dueDate: string;
  reviews: number;
}

export interface HealthLog {
  id: string;
  date: string;
  sleep: number;
  water: number;
  exercise: number;
  mood: number;
  note: string;
}

export interface EducationLog {
  id: string;
  date: string;
  subject: string;
  topic: string;
  hours: number;
  ieltsBand: number | null;
  note: string;
}

export type SettingValue = string | number | boolean | null | Record<string, number>;

export interface SettingRow {
  id: string;
  value: SettingValue;
}

export interface Meta {
  id: string;
  dayOneDate: string;
  userName: string;
}

export interface BackupFile {
  app: "15-yil-hayot-kitobi";
  version: 1;
  exportedAt: string;
  tables: Record<string, unknown[]>;
}

export type PeriodKind = "day" | "week" | "month" | "year";

export interface PlanPriority {
  id: string;
  title: string;
  done: boolean;
}

/** One plan + review page for a day / week / month / year. id = `${kind}:${key}`. */
export interface PeriodPlan {
  id: string;
  kind: PeriodKind;
  key: string;
  focus: string;
  priorities: PlanPriority[];
  wins: string;
  challenges: string;
  lessons: string;
  rating: number;
  updatedAt: number;
}

export type CollectionKind =
  | "bucket"
  | "books"
  | "ideas"
  | "achievements"
  | "people"
  | "rules"
  | "portfolio"
  | "vault";

export interface CollectionItem {
  id: string;
  kind: CollectionKind;
  title: string;
  note: string;
  status: string;
  date: string | null;
  createdAt: number;
  updatedAt: number;
}
