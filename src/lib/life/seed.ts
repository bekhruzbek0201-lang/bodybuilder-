import { CHAPTERS, DEFAULT_AREAS, PHASES } from "@/lib/life/constants";
import { db } from "@/lib/life/db";

const SEED_V3 = "seed:v3";

export async function ensureSeed(): Promise<void> {
  const now = Date.now();
  if ((await db.bookChapters.count()) === 0) {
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
  // v3 starter content is written once. If the user later deletes areas or
  // phases, they stay deleted — the flag prevents re-seeding.
  const flag = await db.settings.get(SEED_V3);
  if (flag) return;
  await db.transaction("rw", db.areas, db.compass, db.settings, async () => {
    if ((await db.areas.count()) === 0) {
      await db.areas.bulkPut(
        DEFAULT_AREAS.map((area, index) => ({
          ...area,
          order: index,
          current: "",
          desired: "",
          goal: "",
          nextStep: "",
          score: 0,
          archived: false,
          updatedAt: now,
        })),
      );
    }
    if ((await db.compass.where("kind").equals("phase").count()) === 0) {
      await db.compass.bulkPut(
        PHASES.map((phase, index) => ({
          id: `phase-${phase.id}`,
          kind: "phase" as const,
          title: phase.title,
          note: phase.note,
          order: index,
          fromYear: phase.from - 14,
          toYear: Math.min(15, phase.to - 14),
          updatedAt: now,
        })),
      );
    }
    await db.settings.put({ id: SEED_V3, value: now });
  });
}
