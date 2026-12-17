import { useLiveQuery } from "dexie-react-hooks";
import { buildAgenda, type AgendaItem } from "@/lib/life/calendar";
import { db } from "@/lib/life/db";

/** Live agenda (events, tasks, goal deadlines, birthdays) for an inclusive date range. */
export function useAgenda(from: string, to: string): AgendaItem[] | undefined {
  return useLiveQuery(async () => {
    const [events, tasks, goals, people] = await Promise.all([
      db.events.toArray(),
      db.tasks.where("dueDate").between(from, to, true, true).toArray(),
      db.goals.where("deadline").between(from, to, true, true).toArray(),
      db.items.where("kind").equals("people").toArray(),
    ]);
    return buildAgenda({ events, tasks, goals, people, from, to });
  }, [from, to]);
}
