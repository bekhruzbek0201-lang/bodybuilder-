import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { Input, Select } from "@/components/ui/Input";
import { Sheet } from "@/components/ui/Sheet";
import { Textarea } from "@/components/ui/Textarea";
import { PRIORITY_LABEL } from "@/lib/life/constants";
import { db, uid } from "@/lib/life/db";
import type { Priority, Subtask } from "@/lib/life/types";
import { useUi } from "@/stores/useUi";

const EMPTY = {
  title: "",
  note: "",
  priority: 2 as Priority,
  dueDate: "",
  goalId: "",
  subtasks: [] as Subtask[],
};

export function TaskSheet() {
  const composer = useUi((state) => state.composer);
  const close = useUi((state) => state.closeComposer);
  const showToast = useUi((state) => state.showToast);
  const open = composer?.kind === "task";
  const taskId = open ? composer.id : undefined;
  const goals = useLiveQuery(() => db.goals.toArray(), [], []);
  const [form, setForm] = useState(EMPTY);
  const [sub, setSub] = useState("");
  const { confirm, dialog } = useConfirm();

  useEffect(() => {
    if (!open) return;
    if (!taskId) {
      setForm(EMPTY);
      return;
    }
    void db.tasks.get(taskId).then((task) => {
      if (!task) return;
      setForm({
        title: task.title,
        note: task.note,
        priority: task.priority,
        dueDate: task.dueDate ?? "",
        goalId: task.goalId ?? "",
        subtasks: task.subtasks ?? [],
      });
    });
  }, [open, taskId]);

  async function save() {
    const title = form.title.trim();
    if (!title) {
      showToast("Sarlavha kerak");
      return;
    }
    const payload = {
      title,
      note: form.note.trim(),
      priority: form.priority,
      dueDate: form.dueDate || null,
      goalId: form.goalId || null,
      subtasks: form.subtasks,
    };
    if (taskId) {
      await db.tasks.update(taskId, payload);
    } else {
      await db.tasks.add({
        id: uid(),
        ...payload,
        done: false,
        createdAt: Date.now(),
        completedAt: null,
      });
    }
    showToast("Saqlandi");
    close();
  }

  async function remove() {
    if (!taskId) return;
    const ok = await confirm({
      title: "Vazifani o'chirish",
      body: "Bu vazifa kitobdan o'chadi. Qaytarib bo'lmaydi.",
    });
    if (!ok) return;
    await db.tasks.delete(taskId);
    showToast("O'chirildi");
    close();
  }

  return (
    <Sheet open={open} onClose={close} title={taskId ? "Vazifani tahrirlash" : "Yangi vazifa"}>
      <div className="grid gap-3 pb-3">
        <Input
          label="Sarlavha"
          value={form.title}
          onChange={(event) => setForm({ ...form, title: event.target.value })}
        />
        <Textarea
          label="Eslatma"
          value={form.note}
          onChange={(event) => setForm({ ...form, note: event.target.value })}
        />
        <div>
          <p className="mb-1.5 text-sm text-dim">Muhimlik</p>
          <div className="grid grid-cols-4 gap-2">
            {([1, 2, 3, 4] as Priority[]).map((priority) => (
              <button
                key={priority}
                type="button"
                onClick={() => setForm({ ...form, priority })}
                className={`min-h-11 rounded-btn border text-xs ${
                  form.priority === priority
                    ? "border-gold bg-gold text-ink"
                    : "border-line text-dim"
                }`}
              >
                {PRIORITY_LABEL[priority]}
              </button>
            ))}
          </div>
        </div>
        <Input
          label="Muddat"
          type="date"
          value={form.dueDate}
          onChange={(event) => setForm({ ...form, dueDate: event.target.value })}
        />
        <Select
          label="Maqsad"
          value={form.goalId}
          onChange={(event) => setForm({ ...form, goalId: event.target.value })}
        >
          <option value="">Bog'lanmagan</option>
          {goals?.map((goal) => (
            <option key={goal.id} value={goal.id}>
              {goal.title}
            </option>
          ))}
        </Select>
        <div>
          <p className="mb-1.5 text-sm text-dim">Kichik qadamlar</p>
          <ul className="mb-2 space-y-2">
            {form.subtasks.map((item) => (
              <li key={item.id} className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label={item.done ? "Bajarilmagan" : "Bajarildi"}
                  onClick={() =>
                    setForm({
                      ...form,
                      subtasks: form.subtasks.map((subtask) =>
                        subtask.id === item.id ? { ...subtask, done: !subtask.done } : subtask,
                      ),
                    })
                  }
                  className={`size-5 shrink-0 rounded-full border ${
                    item.done ? "border-gold bg-gold" : "border-line"
                  }`}
                />
                <span className={item.done ? "text-dim line-through" : ""}>{item.title}</span>
                <button
                  type="button"
                  className="ml-auto min-h-11 px-2 text-sm text-danger"
                  onClick={() =>
                    setForm({
                      ...form,
                      subtasks: form.subtasks.filter((subtask) => subtask.id !== item.id),
                    })
                  }
                >
                  Olib tashlash
                </button>
              </li>
            ))}
          </ul>
          <div className="flex gap-2">
            <Input
              value={sub}
              placeholder="Kichik qadam"
              onChange={(event) => setSub(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  const title = sub.trim();
                  if (!title) return;
                  setForm({
                    ...form,
                    subtasks: [...form.subtasks, { id: uid(), title, done: false }],
                  });
                  setSub("");
                }
              }}
            />
            <Button
              variant="ghost"
              onClick={() => {
                const title = sub.trim();
                if (!title) return;
                setForm({
                  ...form,
                  subtasks: [...form.subtasks, { id: uid(), title, done: false }],
                });
                setSub("");
              }}
            >
              Qo'shish
            </Button>
          </div>
        </div>
        <Button full onClick={() => void save()}>
          Saqlash
        </Button>
        {taskId && (
          <Button variant="danger" full onClick={() => void remove()}>
            O'chirish
          </Button>
        )}
      </div>
      {dialog}
    </Sheet>
  );
}
