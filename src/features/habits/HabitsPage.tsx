import { useLiveQuery } from "dexie-react-hooks";
import { Repeat } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { db } from "@/lib/life/db";
import { habitInsight, loggedDates } from "@/lib/life/streaks";
import { useUi } from "@/stores/useUi";
import { HabitCard } from "@/features/habits/HabitCard";

export function HabitsPage() {
  const habits = useLiveQuery(() => db.habits.filter((habit) => !habit.archived).toArray(), [], undefined);
  const logs = useLiveQuery(() => db.habitLogs.toArray(), [], []);
  const openHabit = useUi((state) => state.openHabit);

  return (
    <div>
      <Header
        title="Odatlar"
        action={
          <Button className="mr-1 px-3" onClick={() => openHabit()}>
            Qo'shish
          </Button>
        }
      />
      <div className="grid gap-3 px-4">
        {habits === undefined && <p className="text-sm text-dim">Ochilmoqda…</p>}
        {habits && habits.length === 0 && (
          <EmptyState
            icon={Repeat}
            title="Odat yo'q"
            text="Har kuni qaytariladigan kichik ishni qo'sh."
            action={<Button onClick={() => openHabit()}>Odat qo'shish</Button>}
          />
        )}
        {habits?.map((habit) => {
          const dates = loggedDates(logs ?? [], habit.id);
          const insight = habitInsight(habit, dates);
          return (
            <HabitCard
              key={habit.id}
              habit={habit}
              consistency={insight.window >= 3 ? insight.consistency : null}
              weekCount={insight.weekCount}
              onOpen={() => openHabit(habit.id)}
            />
          );
        })}
      </div>
    </div>
  );
}
