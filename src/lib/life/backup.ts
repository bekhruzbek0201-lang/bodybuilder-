import { OPTIONAL_TABLES, TABLE_NAMES, type TableName } from "@/lib/life/constants";
import { db } from "@/lib/life/db";
import { ensureSeed } from "@/lib/life/seed";
import type { BackupFile } from "@/lib/life/types";

export async function exportBackup(): Promise<BackupFile> {
  const tables: Record<string, unknown[]> = {};
  for (const name of TABLE_NAMES) {
    tables[name] = await db.table(name).toArray();
  }
  return {
    app: "15-yil-hayot-kitobi",
    version: 1,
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
  link.click();
  URL.revokeObjectURL(url);
}

export function validateBackup(value: unknown): BackupFile {
  if (!value || typeof value !== "object") {
    throw new Error("Fayl noto'g'ri");
  }
  const data = value as Partial<BackupFile>;
  if (data.app !== "15-yil-hayot-kitobi" || data.version !== 1) {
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

export async function restoreBackup(data: BackupFile): Promise<void> {
  const valid = validateBackup(data);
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

export async function resetDatabase(): Promise<void> {
  await db.transaction("rw", db.tables, async () => {
    for (const table of db.tables) await table.clear();
  });
  await ensureSeed();
}
