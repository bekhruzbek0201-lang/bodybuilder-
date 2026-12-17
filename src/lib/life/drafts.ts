import { db } from "@/lib/life/db";
import type { DayEntry } from "@/lib/life/types";

const PREFIX = "15y:draft:";

/**
 * Journal drafts are written synchronously to localStorage on every change.
 * If a tab closed before IndexedDB committed, this moves the newer draft into
 * the database. Runs at startup and before every backup/export.
 */
export async function recoverDrafts(): Promise<number> {
  if (typeof localStorage === "undefined") return 0;
  let recovered = 0;
  for (const key of Object.keys(localStorage)) {
    if (!key.startsWith(PREFIX)) continue;
    try {
      const draft = JSON.parse(localStorage.getItem(key) ?? "null") as DayEntry | null;
      if (!draft?.id) {
        localStorage.removeItem(key);
        continue;
      }
      const stored = await db.days.get(draft.id);
      if ((draft.updatedAt ?? 0) > (stored?.updatedAt ?? 0)) {
        await db.days.put({ ...draft, photos: stored?.photos ?? draft.photos ?? [] });
        recovered += 1;
      }
      localStorage.removeItem(key);
    } catch {
      // Keep the draft for the next attempt.
    }
  }
  return recovered;
}
