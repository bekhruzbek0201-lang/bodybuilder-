import { describe, expect, it } from "vitest";
import { occursOn, overlaps } from "@/lib/life/calendar";
import { isPeriodKeyish, keyToDate, periodKey, periodRange, shiftKey } from "@/lib/life/period";
import { habitInsight, isScheduled, weekdayIndex } from "@/lib/life/streaks";
import { inQuietHours, DEFAULT_NOTIFY } from "@/lib/life/notify";

describe("calendar recurrence", () => {
  it("handles one-off, weekly, monthly, yearly", () => {
    expect(occursOn({ date: "2026-03-10", recurrence: "none", until: null }, "2026-03-10")).toBe(true);
    expect(occursOn({ date: "2026-03-10", recurrence: "none", until: null }, "2026-03-11")).toBe(false);
    expect(occursOn({ date: "2026-03-10", recurrence: "weekly", until: null }, "2026-03-17")).toBe(true);
    expect(occursOn({ date: "2026-03-10", recurrence: "weekly", until: null }, "2026-03-18")).toBe(false);
    expect(occursOn({ date: "2026-03-10", recurrence: "monthly", until: null }, "2026-04-10")).toBe(true);
    expect(occursOn({ date: "2026-03-10", recurrence: "yearly", until: null }, "2027-03-10")).toBe(true);
    expect(occursOn({ date: "2026-03-10", recurrence: "daily", until: null }, "2026-03-09")).toBe(false);
  });
  it("respects the until date", () => {
    expect(occursOn({ date: "2026-03-10", recurrence: "daily", until: "2026-03-12" }, "2026-03-12")).toBe(true);
    expect(occursOn({ date: "2026-03-10", recurrence: "daily", until: "2026-03-12" }, "2026-03-13")).toBe(false);
  });
  it("detects overlapping blocks", () => {
    const hits = overlaps([
      { time: "09:00", endTime: "10:00", title: "A" },
      { time: "09:30", endTime: "11:00", title: "B" },
      { time: "11:00", endTime: "12:00", title: "C" },
    ]);
    expect(hits).toEqual([["A", "B"]]);
  });
});

describe("period keys", () => {
  it("builds quarter keys and ranges", () => {
    expect(periodKey("quarter", new Date(2026, 4, 5))).toBe("2026-Q2");
    expect(periodRange("quarter", "2026-Q2")).toEqual({ from: "2026-04-01", to: "2026-06-30" });
    expect(shiftKey("quarter", "2026-Q4", 1)).toBe("2027-Q1");
    expect(keyToDate("quarter", "2026-Q3").getMonth()).toBe(6);
  });
  it("weeks start on Monday", () => {
    expect(periodKey("week", new Date(2026, 11, 17))).toBe("2026-12-14");
  });
  it("validates key shapes", () => {
    expect(isPeriodKeyish("2026-Q1")).toBe(true);
    expect(isPeriodKeyish("2026-12")).toBe(true);
    expect(isPeriodKeyish("<script>")).toBe(false);
  });
});

describe("habits are forgiving", () => {
  it("weekday helpers", () => {
    expect(weekdayIndex("2026-12-14")).toBe(0); // Monday
    expect(isScheduled([0, 2], "2026-12-16")).toBe(true);
    expect(isScheduled([0, 2], "2026-12-17")).toBe(false);
    expect(isScheduled(undefined, "2026-12-17")).toBe(true);
  });
  it("one missed day does not reset consistency to zero", () => {
    const now = new Date(2026, 11, 17, 12);
    const dates = new Set<string>();
    for (let i = 1; i <= 20; i += 1) {
      if (i === 1) continue; // missed yesterday
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      dates.add(d.toISOString().slice(0, 10));
    }
    const insight = habitInsight({ target: 7, createdAt: new Date(2026, 10, 1).getTime() }, dates, now);
    expect(insight.consistency).toBeGreaterThan(50);
    expect(insight.message).not.toMatch(/yomon|uyat|muvaffaqiyatsiz/i);
  });
});

describe("notifications", () => {
  it("quiet hours wrap around midnight", () => {
    const settings = { ...DEFAULT_NOTIFY, quietFrom: "23:00", quietTo: "07:00" };
    expect(inQuietHours(settings, new Date(2026, 0, 1, 23, 30))).toBe(true);
    expect(inQuietHours(settings, new Date(2026, 0, 1, 6, 59))).toBe(true);
    expect(inQuietHours(settings, new Date(2026, 0, 1, 12, 0))).toBe(false);
  });
});
