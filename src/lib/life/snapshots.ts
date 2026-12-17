import Dexie, { type Table } from "dexie";
import { backupCounts, exportBackup, restoreBackup, validateBackup } from "@/lib/life/backup";
import type { BackupFile } from "@/lib/life/types";

/**
 * Local safety snapshots, stored in a separate IndexedDB database so that a
 * bad restore or an accidental wipe of the main DB can be undone on-device.
 * They do not protect against the browser clearing all site data — cloud and
 * file backups cover that.
 */

export const SNAPSHOTS_CHANGED = "15y:snapshots-changed";

export type SnapshotReason = "daily" | "restore" | "reset" | "manual";

export interface Snapshot {
  id: string;
  createdAt: number;
  reason: SnapshotReason;
  size: number;
  counts: Record<string, number>;
  data: Blob;
}

class SnapshotDB extends Dexie {
  snapshots!: Table<Snapshot, string>;
  constructor() {
    super("hayot-kitobi-snapshots");
    this.version(1).stores({ snapshots: "id, createdAt, reason" });
  }
}

const sdb = new SnapshotDB();
const KEEP = 7;

async function pack(text: string): Promise<Blob> {
  const blob = new Blob([text], { type: "application/json" });
  if (typeof CompressionStream === "undefined") return blob;
  return new Response(blob.stream().pipeThrough(new CompressionStream("gzip"))).blob();
}

async function unpack(blob: Blob): Promise<string> {
  const head = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
  if (head[0] === 0x1f && head[1] === 0x8b && typeof DecompressionStream !== "undefined") {
    return new Response(blob.stream().pipeThrough(new DecompressionStream("gzip"))).text();
  }
  return blob.text();
}

export async function saveSnapshot(reason: SnapshotReason): Promise<Snapshot> {
  const backup = await exportBackup();
  const data = await pack(JSON.stringify(backup));
  const snap: Snapshot = {
    id: crypto.randomUUID(),
    createdAt: Date.now(),
    reason,
    size: data.size,
    counts: backupCounts(backup),
    data,
  };
  await sdb.snapshots.put(snap);
  const all = await sdb.snapshots.orderBy("createdAt").toArray();
  const extra = all.length - KEEP;
  if (extra > 0) await sdb.snapshots.bulkDelete(all.slice(0, extra).map((row) => row.id));
  if (typeof window !== "undefined") window.dispatchEvent(new Event(SNAPSHOTS_CHANGED));
  return snap;
}

export async function listSnapshots(): Promise<Omit<Snapshot, "data">[]> {
  const all = await sdb.snapshots.orderBy("createdAt").reverse().toArray();
  return all.map(({ data: _data, ...rest }) => rest);
}

export async function readSnapshot(id: string): Promise<BackupFile> {
  const snap = await sdb.snapshots.get(id);
  if (!snap) throw new Error("Nusxa topilmadi");
  return validateBackup(JSON.parse(await unpack(snap.data)));
}

export async function restoreSnapshot(id: string): Promise<void> {
  const data = await readSnapshot(id);
  await restoreBackup(data);
}

export async function clearSnapshots(): Promise<void> {
  await sdb.snapshots.clear();
}

/** At most one automatic snapshot per calendar day. */
export async function dailySnapshot(): Promise<boolean> {
  const last = await sdb.snapshots.where("reason").equals("daily").last();
  const today = new Date().toDateString();
  if (last && new Date(last.createdAt).toDateString() === today) return false;
  await saveSnapshot("daily");
  return true;
}

/** Ask the browser not to evict our storage under pressure. */
export async function requestPersistence(): Promise<boolean | null> {
  if (typeof navigator === "undefined" || !navigator.storage?.persist) return null;
  if (await navigator.storage.persisted()) return true;
  return navigator.storage.persist();
}

export async function storageEstimate(): Promise<{ usage: number; quota: number; persisted: boolean } | null> {
  if (typeof navigator === "undefined" || !navigator.storage?.estimate) return null;
  const { usage = 0, quota = 0 } = await navigator.storage.estimate();
  const persisted = navigator.storage.persisted ? await navigator.storage.persisted() : false;
  return { usage, quota, persisted };
}
