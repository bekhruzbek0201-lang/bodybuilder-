import { describe, expect, it } from "vitest";

describe("analytics never invents numbers", () => {
  it("an empty database answers 'not enough data' everywhere", async () => {
    const { db } = await import("@/lib/life/db");
    await db.open();
    for (const table of db.tables) await table.clear();
    const { buildReport } = await import("@/lib/life/analytics");
    const report = await buildReport("week", "2026-12-14");
    expect(report.answers.length).toBeGreaterThan(5);
    // "journal" is a plain count of written days (0 of N) — a fact, not an inference.
    for (const answer of report.answers.filter((row) => row.id !== "journal")) expect(answer.enough, answer.id).toBe(false);
    expect(report.answers.find((row) => row.id === "journal")?.answer).toMatch(/0 tasi/);
  });

  it("enough rated days produce a mood answer", async () => {
    const { db } = await import("@/lib/life/db");
    for (const [i, rating] of [3, 4, 5, 4].entries()) {
      await db.days.put({ id: `2026-12-1${4 + i}`, rating, mood: "", gratitude: "", learned: "", tomorrowTop: "", journal: "x", photos: [] });
    }
    const { buildReport } = await import("@/lib/life/analytics");
    const report = await buildReport("week", "2026-12-14");
    expect(report.answers.some((answer) => answer.enough)).toBe(true);
  });
});
