import { useLiveQuery } from "dexie-react-hooks";
import { Target } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { db } from "@/lib/life/db";
import { useGoals } from "@/stores/useGoals";
import { GoalSheet } from "@/features/goals/GoalSheet";
import { GoalTree } from "@/features/goals/GoalTree";

export function GoalsPage() {
  const goals = useLiveQuery(() => db.goals.toArray(), [], undefined);
  const tasks = useLiveQuery(() => db.tasks.toArray(), [], []);
  const habits = useLiveQuery(() => db.habits.toArray(), [], []);
  const openEditor = useGoals((state) => state.openEditor);

  return (
    <div>
      <Header
        title="Maqsadlar"
        back
        action={
          <Button className="mr-1 px-3" onClick={() => openEditor(null)}>
            Qo'shish
          </Button>
        }
      />
      <div className="px-4">
        {goals === undefined && <p className="text-sm text-dim">Ochilmoqda…</p>}
        {goals && goals.length === 0 && (
          <EmptyState
            icon={Target}
            title="Maqsad yo'q"
            text="15 yillik niyatdan boshla, keyin yil va oylarga bo'l."
            action={<Button onClick={() => openEditor(null)}>Maqsad qo'shish</Button>}
          />
        )}
        {goals && goals.length > 0 && (
          <GoalTree goals={goals} tasks={tasks ?? []} habits={habits ?? []} />
        )}
      </div>
      <GoalSheet />
    </div>
  );
}
