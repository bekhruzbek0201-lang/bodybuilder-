import Dexie from "dexie";
import { describe, expect, it } from "vitest";

/**
 * Migration safety: a database created by the original v1 app must open under
 * the current schema with every row intact, and backups must round-trip.
 */
describe("database migration and backup", () => {
  it("v1 data survives the upgrade to the current version", async () => {
    const old = new Dexie("hayot-kitobi");
    old.version(1).stores({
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
    await old.open();
    await old.table("days").put({ id: "2025-01-05", rating: 4, mood: "", gratitude: "Oilam", learned: "", tomorrowTop: "", journal: "Birinchi yozuv", photos: [] });
    await old.table("tasks").put({ id: "t1", title: "Eski vazifa", note: "", done: false, priority: 2, dueDate: "2025-01-06", goalId: null, createdAt: 1, completedAt: null, subtasks: [] });
    await old.table("habits").put({ id: "h1", name: "Kitob", icon: "book", target: 5, goalId: null, archived: false, createdAt: 1 });
    await old.table("meta").put({ id: "profile", userName: "Test", dayOneDate: "2025-01-01", onboarded: true });
    old.close();

    const { db, DB_VERSION } = await import("@/lib/life/db");
    await db.open();
    expect(db.verno).toBe(DB_VERSION);
    expect((await db.days.get("2025-01-05"))?.journal).toBe("Birinchi yozuv");
    expect((await db.tasks.get("t1"))?.title).toBe("Eski vazifa");
    expect(await db.habits.count()).toBe(1);
    expect(await db.areas.count()).toBe(0);

    const { ensureSeed } = await import("@/lib/life/seed");
    await ensureSeed();
    expect((await db.days.get("2025-01-05"))?.journal).toBe("Birinchi yozuv");
    expect(await db.areas.count()).toBeGreaterThan(0);
  });

  it("backup → wipe → restore round-trips every row; v1 files still validate", async () => {
    const { db } = await import("@/lib/life/db");
    const { exportBackup, restoreBackup, validateBackup, backupCounts, resetDatabase } = await import("@/lib/life/backup");
    await db.notes.put({ id: "n1", kind: "note", title: "Saboq", body: "Sabr", tags: ["hayot"], source: "", createdAt: 1, updatedAt: 1 });
    const backup = await exportBackup();
    const before = backupCounts(backup);

    await resetDatabase();
    expect(await db.days.get("2025-01-05")).toBeUndefined();

    await restoreBackup(validateBackup(JSON.parse(JSON.stringify(backup))));
    const after = backupCounts(await exportBackup());
    expect(after).toEqual(before);
    expect((await db.notes.get("n1"))?.body).toBe("Sabr");

    const v1 = { app: "15-yil-hayot-kitobi", version: 1, exportedAt: new Date().toISOString(), tables: { ...backup.tables } } as Record<string, unknown>;
    const tables = v1.tables as Record<string, unknown>;
    for (const name of ["periods", "items", "areas", "compass", "decisions", "events", "notes"]) delete tables[name];
    const valid = validateBackup(v1);
    expect(Array.isArray(valid.tables.notes)).toBe(true);
    expect(() => validateBackup({ app: "boshqa", version: 1, tables: {} })).toThrow();
    expect(() => validateBackup({ ...backup, tables: { ...backup.tables, days: [{ noId: true }] } })).toThrow();
  });

  it("reset and restore keep a local safety snapshot that can be restored", async () => {
    const { db } = await import("@/lib/life/db");
    const { resetDatabase } = await import("@/lib/life/backup");
    const { listSnapshots, restoreSnapshot } = await import("@/lib/life/snapshots");
    await db.days.put({ id: "2026-12-17", rating: 5, mood: "", gratitude: "", learned: "", tomorrowTop: "", journal: "Saqlanishi kerak", photos: [] });
    await resetDatabase();
    expect(await db.days.get("2026-12-17")).toBeUndefined();
    const snaps = await listSnapshots();
    const reset = snaps.find((snap) => snap.reason === "reset");
    expect(reset).toBeTruthy();
    await restoreSnapshot(reset!.id);
    expect((await db.days.get("2026-12-17"))?.journal).toBe("Saqlanishi kerak");
  });
});

describe("journal drafts", () => {
  it("a newer draft left by an abrupt close is moved into the database", async () => {
    const { db } = await import("@/lib/life/db");
    const { recoverDrafts } = await import("@/lib/life/drafts");
    await db.days.put({ id: "2026-12-01", rating: 0, mood: "", gratitude: "", learned: "", tomorrowTop: "", journal: "eski", photos: ["p1"], updatedAt: 100 });
    localStorage.setItem("15y:draft:2026-12-01", JSON.stringify({ id: "2026-12-01", rating: 0, mood: "", gratitude: "", learned: "", tomorrowTop: "", journal: "yangi so'zlar", photos: [], updatedAt: 200 }));
    expect(await recoverDrafts()).toBe(1);
    const row = await db.days.get("2026-12-01");
    expect(row?.journal).toBe("yangi so'zlar");
    expect(row?.photos).toEqual(["p1"]);
    expect(localStorage.getItem("15y:draft:2026-12-01")).toBeNull();
    localStorage.setItem("15y:draft:2026-12-01", JSON.stringify({ id: "2026-12-01", journal: "eskiroq", photos: [], updatedAt: 50 }));
    expect(await recoverDrafts()).toBe(0);
    expect((await db.days.get("2026-12-01"))?.journal).toBe("yangi so'zlar");
  });
});
