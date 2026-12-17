import { LEVELS } from "@/lib/life/constants";
import type { Goal, GoalLevel, Task } from "@/lib/life/types";

export function progressOf(goal: Goal, goals: Goal[], tasks: Task[]): number {
  if (goal.status === "done") return 100;
  const children = goals.filter((item) => item.parentId === goal.id);
  if (children.length) {
    const avg =
      children.reduce((sum, child) => sum + progressOf(child, goals, tasks), 0) / children.length;
    return Math.round(avg);
  }
  const linked = tasks.filter((task) => task.goalId === goal.id);
  if (linked.length) {
    return Math.round((linked.filter((task) => task.done).length / linked.length) * 100);
  }
  const steps = goal.milestones ?? [];
  if (steps.length) return Math.round((steps.filter((step) => step.done).length / steps.length) * 100);
  return Math.max(0, Math.min(100, Math.round(goal.progress)));
}

export function levelIndex(level: GoalLevel): number {
  return LEVELS.findIndex((item) => item.id === level);
}

export function nextLevel(level: GoalLevel): GoalLevel | null {
  const index = levelIndex(level);
  return LEVELS[index + 1]?.id ?? null;
}

export function createsCycle(goals: Goal[], id: string, parentId: string | null): boolean {
  let cursor = parentId;
  const seen = new Set<string>();
  while (cursor) {
    if (cursor === id || seen.has(cursor)) return true;
    seen.add(cursor);
    cursor = goals.find((goal) => goal.id === cursor)?.parentId ?? null;
  }
  return false;
}
