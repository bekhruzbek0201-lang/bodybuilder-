import { CHAPTERS } from "@/lib/life/constants";
import { db } from "@/lib/life/db";

export async function ensureSeed(): Promise<void> {
  const count = await db.bookChapters.count();
  if (count > 0) return;
  const now = Date.now();
  await db.bookChapters.bulkPut(
    CHAPTERS.map((chapter) => ({
      id: `chapter-${chapter.year}`,
      year: chapter.year,
      title: chapter.title,
      blocks: [],
      lastEdited: now,
    })),
  );
}
