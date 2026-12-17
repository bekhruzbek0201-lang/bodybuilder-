import { useLiveQuery } from "dexie-react-hooks";
import { addDays, format, startOfWeek } from "date-fns";
import { BookOpen, CheckSquare, Flame, NotebookPen } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Card } from "@/components/ui/Card";
import { Sparkline } from "@/components/ui/Sparkline";
import { db } from "@/lib/life/db";
import { loggedDates, streakFor } from "@/lib/life/streaks";
import { InsightCards } from "@/features/stats/InsightCards";

export function StatsPage() {
  const tasks = useLiveQuery(() => db.tasks.toArray(), [], []);
  const habits = useLiveQuery(() => db.habits.toArray(), [], []);
  const logs = useLiveQuery(() => db.habitLogs.toArray(), [], []);
  const days = useLiveQuery(() => db.days.toArray(), [], []);
  const chapters = useLiveQuery(() => db.bookChapters.toArray(), [], []);

  const done = (tasks ?? []).filter((task) => task.done).length;
  const journaled = (days ?? []).filter(
    (day) => day.journal || day.gratitude || day.learned || day.rating > 0,
  ).length;
  const blocks = (chapters ?? []).reduce((sum, chapter) => sum + chapter.blocks.length, 0);
  const bestStreak = Math.max(
    0,
    ...(habits ?? []).map((habit) => streakFor(loggedDates(logs ?? [], habit.id))),
  );

  const weeks = Array.from({ length: 8 }, (_, index) => {
    const start = startOfWeek(addDays(new Date(), (index - 7) * 7), { weekStartsOn: 1 });
    const from = format(start, "yyyy-MM-dd");
    const to = format(addDays(start, 6), "yyyy-MM-dd");
    const taskCount = (tasks ?? []).filter((task) => {
      if (!task.completedAt) return false;
      const date = format(new Date(task.completedAt), "yyyy-MM-dd");
      return date >= from && date <= to;
    }).length;
    const habitCount = (logs ?? []).filter((log) => log.date >= from && log.date <= to && log.value > 0).length;
    const dayCount = (days ?? []).filter((day) => day.id >= from && day.id <= to && (day.journal || day.rating > 0)).length;
    return taskCount + habitCount + dayCount;
  });

  const empty = done + journaled + blocks + bestStreak === 0;

  return (
    <div>
      <Header title="Statistika" back />
      <div className="grid gap-4 px-4">
        {empty && <p className="text-sm text-dim">Hali iz qoldirmading — bugundan boshlaymiz.</p>}
        <InsightCards
          items={[
            { label: "Bajarilgan vazifa", value: String(done), icon: CheckSquare },
            { label: "Eng uzun seriya", value: String(bestStreak), icon: Flame },
            { label: "Jurnal kunlari", value: String(journaled), icon: NotebookPen },
            { label: "Kitob betlari", value: String(blocks), icon: BookOpen },
          ]}
        />
        <Card>
          <h2 className="font-serif text-2xl">Sakkiz hafta</h2>
          <Sparkline values={weeks} />
        </Card>
      </div>
    </div>
  );
}
