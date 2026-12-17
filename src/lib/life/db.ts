import Dexie, { type Table } from "dexie";
import type {
  BookChapter,
  DayEntry,
  EducationLog,
  Flashcard,
  Goal,
  Habit,
  HabitLog,
  HealthLog,
  Meta,
  SettingRow,
  Task,
  TimeCapsule,
  Transaction,
  Wallet,
  PeriodPlan,
  CollectionItem,
} from "@/lib/life/types";

export class LifeDB extends Dexie {
  tasks!: Table<Task, string>;
  habits!: Table<Habit, string>;
  habitLogs!: Table<HabitLog, string>;
  days!: Table<DayEntry, string>;
  goals!: Table<Goal, string>;
  bookChapters!: Table<BookChapter, string>;
  timeCapsules!: Table<TimeCapsule, string>;
  transactions!: Table<Transaction, string>;
  wallets!: Table<Wallet, string>;
  flashcards!: Table<Flashcard, string>;
  healthLogs!: Table<HealthLog, string>;
  educationLogs!: Table<EducationLog, string>;
  settings!: Table<SettingRow, string>;
  meta!: Table<Meta, string>;
  periods!: Table<PeriodPlan, string>;
  items!: Table<CollectionItem, string>;

  constructor() {
    super("hayot-kitobi");
    this.version(1).stores({
      tasks: "id, done, priority, dueDate, goalId, createdAt, completedAt",
      habits: "id, goalId, archived, createdAt",
      habitLogs: "id, habitId, date, [habitId+date]",
      days: "id, rating",
      goals: "id, level, parentId, status, deadline, createdAt",
      bookChapters: "id, year, lastEdited",
      timeCapsules: "id, openAt, opened, createdAt",
      transactions: "id, type, category, wallet, date",
      wallets: "id",
      flashcards: "id, deck, dueDate",
      healthLogs: "id, date",
      educationLogs: "id, date, subject",
      settings: "id",
      meta: "id",
    });
    // v2: additive only — plans/reviews per period and generic collections.
    this.version(2).stores({
      periods: "id, kind, key, updatedAt",
      items: "id, kind, status, date, createdAt",
    });
    // Later versions must call .upgrade() and never delete user tables.
  }
}

export const db = new LifeDB();

export function habitLogId(habitId: string, date: string): string {
  return `${habitId}_${date}`;
}

export function uid(): string {
  return crypto.randomUUID();
}
