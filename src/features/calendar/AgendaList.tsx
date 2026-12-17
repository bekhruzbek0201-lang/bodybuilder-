import { useNavigate } from "@tanstack/react-router";
import { Cake, CalendarClock, Check, Flag, GraduationCap, Star, Timer, Users } from "lucide-react";
import { cn } from "@/lib/cn";
import type { AgendaItem, AgendaKind } from "@/lib/life/calendar";
import { db } from "@/lib/life/db";
import type { CalEvent } from "@/lib/life/types";
import { useUi } from "@/stores/useUi";

export const AGENDA_ICON: Record<AgendaKind, typeof Flag> = {
  event: CalendarClock,
  meeting: Users,
  exam: GraduationCap,
  important: Star,
  block: Timer,
  task: Check,
  goal: Flag,
  birthday: Cake,
};

export const AGENDA_TONE: Record<AgendaKind, string> = {
  event: "bg-[#7C9CBF]",
  meeting: "bg-[#9C8ADE]",
  exam: "bg-danger",
  important: "bg-gold",
  block: "bg-[#6FB7B7]",
  task: "bg-success",
  goal: "bg-gold-soft",
  birthday: "bg-[#E58A8A]",
};

export function AgendaList({
  items,
  onEditEvent,
  empty = "Bu kunda hech narsa rejalashtirilmagan.",
}: {
  items: AgendaItem[];
  onEditEvent: (event: CalEvent) => void;
  empty?: string;
}) {
  const navigate = useNavigate();
  const openTask = useUi((state) => state.openTask);
  const showToast = useUi((state) => state.showToast);

  async function open(item: AgendaItem) {
    if (item.kind === "task") return openTask(item.refId);
    if (item.kind === "goal") return void navigate({ to: "/goals" });
    if (item.kind === "birthday") return void navigate({ to: "/people" });
    const event = await db.events.get(item.refId);
    if (event) onEditEvent(event);
  }

  async function toggle(item: AgendaItem) {
    if (item.kind === "task") {
      const task = await db.tasks.get(item.refId);
      if (!task) return;
      const done = !task.done;
      await db.tasks.update(task.id, { done, completedAt: done ? Date.now() : null });
      showToast(done ? "Bajarildi" : "Qaytarildi");
    }
  }

  if (items.length === 0) return <p className="text-sm text-dim">{empty}</p>;
  return (
    <ul className="grid gap-1.5">
      {items.map((item) => {
        const Icon = AGENDA_ICON[item.kind];
        return (
          <li key={item.key} className="flex items-center gap-2 rounded-btn border border-line bg-surface">
            {item.kind === "task" ? (
              <button
                type="button"
                aria-label={item.done ? "Qaytarish" : "Bajarildi"}
                onClick={() => void toggle(item)}
                className="grid size-11 shrink-0 place-items-center"
              >
                <span className={cn("grid size-5 place-items-center rounded-full border border-gold", item.done && "bg-gold text-ink")}>
                  {item.done && <Check className="size-3.5" />}
                </span>
              </button>
            ) : (
              <span className="grid size-11 shrink-0 place-items-center">
                <Icon className="size-4 text-gold" />
              </span>
            )}
            <button type="button" onClick={() => void open(item)} className="min-w-0 flex-1 py-2.5 pr-3 text-left">
              <span className={cn("block truncate text-sm", item.done && "text-dim line-through")}>{item.title}</span>
              <span className="block text-xs text-dim tabular-nums">
                {item.time ? `${item.time}${item.endTime ? `–${item.endTime}` : ""}` : "Kun davomida"}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
