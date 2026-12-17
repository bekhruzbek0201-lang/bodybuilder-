import type { Goal, Habit, Task } from "@/lib/life/types";
import { progressOf } from "@/lib/life/progress";
import { useGoals } from "@/stores/useGoals";
import { GoalCard } from "@/features/goals/GoalCard";

export function GoalTree({
  goals,
  tasks,
  habits,
}: {
  goals: Goal[];
  tasks: Task[];
  habits: Habit[];
}) {
  const expanded = useGoals((state) => state.expanded);
  const toggle = useGoals((state) => state.toggle);
  const openEditor = useGoals((state) => state.openEditor);
  const roots = goals.filter((goal) => !goal.parentId || !goals.some((item) => item.id === goal.parentId));

  function render(goal: Goal, depth: number) {
    const children = goals.filter((item) => item.parentId === goal.id);
    const open = expanded[goal.id] ?? depth < 2;
    return (
      <div key={goal.id} className="grid gap-2">
        <GoalCard
          goal={goal}
          progress={progressOf(goal, goals, tasks)}
          childCount={children.length}
          taskCount={tasks.filter((task) => task.goalId === goal.id).length}
          habitCount={habits.filter((habit) => habit.goalId === goal.id && !habit.archived).length}
          expanded={open}
          depth={depth}
          onToggle={() => toggle(goal.id)}
          onOpen={() => openEditor(goal.id)}
          onAddChild={() => openEditor(null, goal.id)}
        />
        {open && children.map((child) => render(child, depth + 1))}
      </div>
    );
  }

  return <div className="grid gap-2">{roots.map((goal) => render(goal, 0))}</div>;
}
