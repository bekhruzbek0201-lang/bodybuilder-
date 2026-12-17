import { HabitCheckSheet, HabitSheet } from "@/features/habits/HabitSheet";
import { TransactionSheet } from "@/features/finance/TransactionSheet";
import { TaskSheet } from "@/features/tasks/TaskSheet";

export function GlobalSheets() {
  return (
    <>
      <TaskSheet />
      <HabitSheet />
      <HabitCheckSheet />
      <TransactionSheet />
    </>
  );
}
