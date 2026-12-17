import { HabitCheckSheet, HabitSheet } from "@/features/habits/HabitSheet";
import { TransactionSheet } from "@/features/finance/TransactionSheet";
import { GoalSheet } from "@/features/goals/GoalSheet";
import { TaskSheet } from "@/features/tasks/TaskSheet";

export function GlobalSheets() {
  return (
    <>
      <TaskSheet />
      <GoalSheet />
      <HabitSheet />
      <HabitCheckSheet />
      <TransactionSheet />
    </>
  );
}
