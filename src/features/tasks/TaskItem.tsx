import { PRIORITY_LABEL } from "@/lib/life/constants";
import { formatShort, todayISO } from "@/lib/life/date";
import type { Task } from "@/lib/life/types";
import { useLongPress } from "@/components/ui/useLongPress";
import { cn } from "@/lib/cn";

export function TaskItem({
  task,
  onToggle,
  onOpen,
}: {
  task: Task;
  onToggle: (task: Task) => void;
  onOpen: (task: Task) => void;
}) {
  const press = useLongPress(() => onOpen(task));
  const doneSubs = task.subtasks.filter((item) => item.done).length;
  const overdue = Boolean(task.dueDate && !task.done && task.dueDate < todayISO());
  return (
    <div
      className="flex items-center gap-2 rounded-card border border-line bg-surface px-2 py-1 transition duration-200 hover:shadow-gold"
      {...press}
    >
      <button
        type="button"
        aria-label={task.done ? "Qaytarish" : "Bajarildi"}
        onClick={() => onToggle(task)}
        className="grid size-11 place-items-center"
      >
        <span
          className={cn(
            "size-5 rounded-full border",
            task.done ? "border-gold bg-gold" : "border-gold-soft",
          )}
        />
      </button>
      <button type="button" onClick={() => onOpen(task)} className="min-w-0 flex-1 py-2 text-left">
        <span className={cn("block truncate", task.done && "text-dim line-through")}>{task.title}</span>
        <span className="mt-0.5 flex flex-wrap gap-2 text-xs text-dim">
          <span className={task.priority >= 3 ? "text-gold" : ""}>{PRIORITY_LABEL[task.priority]}</span>
          {task.dueDate && (
            <span className={overdue ? "text-danger" : ""}>
              {overdue ? "Kechikkan · " : ""}
              {formatShort(task.dueDate)}
            </span>
          )}
          {task.subtasks.length > 0 && (
            <span>
              {doneSubs}/{task.subtasks.length}
            </span>
          )}
        </span>
      </button>
    </div>
  );
}
