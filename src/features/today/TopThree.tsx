import type { Task } from "@/lib/life/types";
import { cn } from "@/lib/cn";

export function TopThree({
  tasks,
  onToggle,
}: {
  tasks: Task[];
  onToggle: (task: Task) => void;
}) {
  return (
    <section>
      <h2 className="mb-2 font-serif text-2xl text-text">Bugungi uchta</h2>
      {tasks.length === 0 ? (
        <p className="text-sm text-dim">Muhim ishlar shu yerda turadi. Vazifa qo'sh.</p>
      ) : (
        <ol className="grid gap-2">
          {tasks.map((task, index) => (
            <li key={task.id}>
              <button
                type="button"
                onClick={() => onToggle(task)}
                className="flex min-h-14 w-full items-center gap-3 rounded-card border border-line bg-surface px-3 text-left hover:shadow-gold"
              >
                <span className="font-serif text-2xl text-gold">{index + 1}</span>
                <span className={cn("flex-1", task.done && "text-dim line-through")}>{task.title}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
