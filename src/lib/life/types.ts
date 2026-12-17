export type Priority = 1 | 2 | 3 | 4;
export type GoalLevel = "15y" | "year" | "quarter" | "month" | "week" | "day";
export type GoalStatus = "active" | "done" | "paused";
export type TxType = "income" | "expense";
export type ThemeName = "dark" | "ivory" | "system";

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
  /** v3 optional fields. */
  projectId?: string | null;
  areaId?: string | null;
  /** "HH:MM" — optional time of day. */
  dueTime?: string | null;
  /** Rough effort in minutes, used for overload warnings. */
  estimate?: number | null;
}

export interface Habit {
  id: string;
  name: string;
  icon: string;
  color: string;
  /** Target days per week (1–7). */
  target: number;
  goalId: string | null;
  createdAt: number;
  archived: boolean;
  /** Optional fixed weekdays (0 = Monday … 6 = Sunday). Empty/undefined = any day. */
  days?: number[];
  areaId?: string | null;
  /** "HH:MM" local time for an optional reminder. */
  remindAt?: string | null;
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
  /** v3 optional fields — older entries simply lack them. */
  events?: string;
  challenges?: string;
  memorable?: boolean;
  updatedAt?: number;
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
  /** v3 optional fields. */
  why?: string;
  expected?: string;
  obstacles?: string;
  lessons?: string;
  areaId?: string | null;
  milestones?: Subtask[];
  completedAt?: number | null;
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
  /** 1 = original, 2 = adds v3 tables (areas, compass, decisions, events, notes). */
  version: 1 | 2;
  exportedAt: string;
  tables: Record<string, unknown[]>;
}

export type PeriodKind = "day" | "week" | "month" | "quarter" | "year";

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
  | "vault"
  | "projects"
  | "skills"
  | "savings";

export interface CollectionItem {
  id: string;
  kind: CollectionKind;
  title: string;
  note: string;
  status: string;
  date: string | null;
  createdAt: number;
  updatedAt: number;
  /** v3 optional fields. */
  tags?: string[];
  areaId?: string | null;
  /** Savings: amount saved so far. */
  amount?: number | null;
  /** Savings: target amount. */
  target?: number | null;
  /** People: keep-in-touch interval in days. */
  every?: number | null;
  /** People: last contact date (yyyy-MM-dd). */
  lastContact?: string | null;
}

/** A user-editable life area (Ta'lim, Sog'liq, ...). */
export interface LifeArea {
  id: string;
  name: string;
  icon: string;
  color: string;
  order: number;
  current: string;
  desired: string;
  goal: string;
  nextStep: string;
  /** Self-assessed 1–10, 0 = not rated. */
  score: number;
  archived: boolean;
  updatedAt: number;
}

export type CompassKind = "philosophy" | "futureSelf" | "value" | "priority" | "phase";

export interface CompassEntry {
  id: string;
  kind: CompassKind;
  title: string;
  note: string;
  order: number;
  /** Phases only: inclusive year range (1–15) of the 15-year journey. */
  fromYear?: number;
  toYear?: number;
  updatedAt: number;
}

export type DecisionStatus = "open" | "reviewed";

export interface Decision {
  id: string;
  title: string;
  reason: string;
  options: string;
  expected: string;
  date: string;
  outcome: string;
  lesson: string;
  areaId: string | null;
  reviewAt: string | null;
  status: DecisionStatus;
  createdAt: number;
  updatedAt: number;
}

export type EventKind = "event" | "meeting" | "exam" | "important" | "block";
export type Recurrence = "none" | "daily" | "weekly" | "monthly" | "yearly";

export interface CalEvent {
  id: string;
  title: string;
  kind: EventKind;
  /** Start date yyyy-MM-dd (first occurrence). */
  date: string;
  /** "HH:MM" or null for all-day. */
  time: string | null;
  endTime: string | null;
  recurrence: Recurrence;
  /** Optional last date for recurring events. */
  until: string | null;
  /** Minutes before start; null = no reminder. */
  remind: number | null;
  note: string;
  areaId: string | null;
  done?: boolean;
  createdAt: number;
  updatedAt: number;
}

export type NoteKind = "note" | "summary" | "quote" | "idea" | "subject" | "doc";

export interface KnowledgeNote {
  id: string;
  kind: NoteKind;
  title: string;
  body: string;
  tags: string[];
  source: string;
  createdAt: number;
  updatedAt: number;
}
