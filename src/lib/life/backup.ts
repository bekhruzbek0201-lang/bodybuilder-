import { OPTIONAL_TABLES, TABLE_NAMES, type TableName } from "@/lib/life/constants";
import { db } from "@/lib/life/db";
import { ensureSeed } from "@/lib/life/seed";
import type { BackupFile } from "@/lib/life/types";

export async function exportBackup(): Promise<BackupFile> {
  const { recoverDrafts } = await import("@/lib/life/drafts");
  await recoverDrafts().catch(() => 0);
  const tables: Record<string, unknown[]> = {};
  for (const name of TABLE_NAMES) {
    tables[name] = await db.table(name).toArray();
  }
  return {
    app: "15-yil-hayot-kitobi",
    version: 2,
    exportedAt: new Date().toISOString(),
    tables,
  };
}

export function downloadBackup(data: BackupFile): void {
  const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `hayot-kitobi-${data.exportedAt.slice(0, 10)}.json`;
  try {
    localStorage.setItem(LAST_EXPORT_KEY, String(Date.now()));
  } catch {
    /* ignore */
  }
  link.click();
  URL.revokeObjectURL(url);
}

export function validateBackup(value: unknown): BackupFile {
  if (!value || typeof value !== "object") {
    throw new Error("Fayl noto'g'ri");
  }
  const data = value as Partial<BackupFile>;
  if (data.app !== "15-yil-hayot-kitobi" || (data.version !== 1 && data.version !== 2)) {
    throw new Error("Bu Hayot kitobi nusxasi emas");
  }
  if (!data.tables || typeof data.tables !== "object") {
    throw new Error("Jadvallar topilmadi");
  }
  for (const name of TABLE_NAMES) {
    if (!(name in data.tables) && OPTIONAL_TABLES.includes(name)) {
      data.tables[name] = [];
    }
    const rows = data.tables[name];
    if (!Array.isArray(rows)) {
      throw new Error(`"${name}" jadvali yo'q`);
    }
    for (const row of rows) {
      if (!row || typeof row !== "object" || typeof (row as { id?: unknown }).id !== "string") {
        throw new Error(`"${name}" ichida yaroqsiz yozuv`);
      }
    }
  }
  return data as BackupFile;
}

/** Row counts per table — used to verify a backup before and after restore. */
export function backupCounts(data: BackupFile): Record<string, number> {
  return Object.fromEntries(TABLE_NAMES.map((name) => [name, data.tables[name]?.length ?? 0]));
}

export async function restoreBackup(data: BackupFile, options: { snapshot?: boolean } = {}): Promise<void> {
  const valid = validateBackup(data);
  if (options.snapshot !== false) {
    // Safety net: keep a local copy of what is about to be replaced.
    const { saveSnapshot } = await import("@/lib/life/snapshots");
    await saveSnapshot("restore").catch(() => undefined);
  }
  await db.transaction("rw", db.tables, async () => {
    for (const name of TABLE_NAMES) {
      const table = db.table(name as TableName);
      await table.clear();
      if (valid.tables[name].length) {
        await table.bulkAdd(valid.tables[name]);
      }
    }
  });
  await ensureSeed();
}

export const LAST_EXPORT_KEY = "15y:last-export";

/** Clears the main DB. A local safety snapshot is taken first, so this is undoable on this device. */
export async function resetDatabase(): Promise<void> {
  const { saveSnapshot } = await import("@/lib/life/snapshots");
  await saveSnapshot("reset");
  await db.transaction("rw", db.tables, async () => {
    for (const table of db.tables) await table.clear();
  });
  await ensureSeed();
}

/** Deletes every local trace: IndexedDB tables, snapshots, caches and local settings. */
export async function wipeEverything(): Promise<void> {
  await db.transaction("rw", db.tables, async () => {
    for (const table of db.tables) await table.clear();
  });
  const { clearSnapshots } = await import("@/lib/life/snapshots");
  await clearSnapshots().catch(() => undefined);
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith("15y")) localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
  if (typeof caches !== "undefined") {
    for (const key of await caches.keys()) await caches.delete(key);
  }
  await ensureSeed();
}
