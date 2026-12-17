import { useLiveQuery } from "dexie-react-hooks";
import { ListTodo } from "lucide-react";
import { useMemo, useState } from "react";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { EmptyState } from "@/components/ui/EmptyState";
import { db } from "@/lib/life/db";
import { todayISO } from "@/lib/life/date";
import type { Task } from "@/lib/life/types";
import { useUi } from "@/stores/useUi";
import { TaskItem } from "@/features/tasks/TaskItem";

const FILTERS = ["Hammasi", "Bugun", "Muhim", "Bajarilgan"] as const;
type Filter = (typeof FILTERS)[number];

export function TasksPage() {
  const tasks = useLiveQuery(() => db.tasks.toArray(), [], undefined);
  const [filter, setFilter] = useState<Filter>("Hammasi");
  const openTask = useUi((state) => state.openTask);
  const showToast = useUi((state) => state.showToast);
  const today = todayISO();

  const visible = useMemo(() => {
    const list = tasks ?? [];
    const filtered = list.filter((task) => {
      if (filter === "Bugun") return !task.done && (task.dueDate === today || (task.dueDate !== null && task.dueDate < today));
      if (filter === "Muhim") return !task.done && task.priority >= 3;
      if (filter === "Bajarilgan") return task.done;
      return true;
    });
    return filtered.sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      if (a.priority !== b.priority) return b.priority - a.priority;
      return (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999");
    });
  }, [tasks, filter, today]);

  async function toggle(task: Task) {
    const done = !task.done;
    await db.tasks.update(task.id, {
      done,
      completedAt: done ? Date.now() : null,
      subtasks: done ? task.subtasks.map((item) => ({ ...item, done: true })) : task.subtasks,
    });
    showToast(done ? "Bajarildi" : "Qaytarildi");
  }

  return (
    <div>
      <Header
        title="Vazifalar"
        action={
          <Button className="mr-1 px-3" onClick={() => openTask()}>
            Qo'shish
          </Button>
        }
      />
      <div className="flex gap-2 overflow-x-auto px-4 pb-3">
        {FILTERS.map((item) => (
          <Chip key={item} active={filter === item} onClick={() => setFilter(item)}>
            {item}
          </Chip>
        ))}
      </div>
      <div className="grid gap-2 px-4">
        {tasks === undefined && <p className="text-sm text-dim">Ochilmoqda…</p>}
        {tasks && visible.length === 0 && (
          <EmptyState
            icon={ListTodo}
            title="Vazifa yo'q"
            text="Birinchi ishni yoz. Uzoq bosib tahrirlash mumkin."
            action={<Button onClick={() => openTask()}>Vazifa qo'shish</Button>}
          />
        )}
        {visible.map((task) => (
          <TaskItem key={task.id} task={task} onToggle={(item) => void toggle(item)} onOpen={(item) => openTask(item.id)} />
        ))}
      </div>
    </div>
  );
}
