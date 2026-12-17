import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { Input, Select } from "@/components/ui/Input";
import { Sheet } from "@/components/ui/Sheet";
import { Textarea } from "@/components/ui/Textarea";
import { LEVELS, STATUS_LABEL } from "@/lib/life/constants";
import { db, uid } from "@/lib/life/db";
import { createsCycle, levelIndex, nextLevel } from "@/lib/life/progress";
import type { GoalLevel, GoalStatus } from "@/lib/life/types";
import { useGoals } from "@/stores/useGoals";
import { useUi } from "@/stores/useUi";

export function GoalSheet() {
  const open = useGoals((state) => state.editorOpen);
  const editingId = useGoals((state) => state.editingId);
  const parentForNew = useGoals((state) => state.parentForNew);
  const close = useGoals((state) => state.closeEditor);
  const showToast = useUi((state) => state.showToast);
  const goals = useLiveQuery(() => db.goals.toArray(), [], []);
  const tasks = useLiveQuery(
    () => (editingId ? db.tasks.where("goalId").equals(editingId).toArray() : []),
    [editingId],
    [],
  );
  const habits = useLiveQuery(
    () => (editingId ? db.habits.where("goalId").equals(editingId).toArray() : []),
    [editingId],
    [],
  );
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [level, setLevel] = useState<GoalLevel>("year");
  const [parentId, setParentId] = useState("");
  const [deadline, setDeadline] = useState("");
  const [status, setStatus] = useState<GoalStatus>("active");
  const [progress, setProgress] = useState(0);
  const { confirm, dialog } = useConfirm();

  useEffect(() => {
    if (!open) return;
    let cancel = false;
    void (async () => {
      const all = await db.goals.toArray();
      if (cancel) return;
      if (editingId) {
        const goal = all.find((item) => item.id === editingId);
        if (!goal) return;
        setTitle(goal.title);
        setDescription(goal.description);
        setLevel(goal.level);
        setParentId(goal.parentId ?? "");
        setDeadline(goal.deadline ?? "");
        setStatus(goal.status);
        setProgress(goal.progress);
        return;
      }
      const parent = all.find((goal) => goal.id === parentForNew);
      setTitle("");
      setDescription("");
      setLevel(parent ? (nextLevel(parent.level) ?? "day") : "year");
      setParentId(parent?.id ?? "");
      setDeadline("");
      setStatus("active");
      setProgress(0);
    })();
    return () => {
      cancel = true;
    };
  }, [open, editingId, parentForNew]);

  const parents = (goals ?? []).filter((goal) => {
    if (editingId && goal.id === editingId) return false;
    if (levelIndex(goal.level) >= levelIndex(level)) return false;
    if (editingId && createsCycle(goals ?? [], editingId, goal.id)) return false;
    return true;
  });

  async function save() {
    const name = title.trim();
    if (!name) {
      showToast("Nom kerak");
      return;
    }
    const nextParent = parentId || null;
    if (editingId && createsCycle(goals ?? [], editingId, nextParent)) {
      showToast("Bu bog'lanish aylanma");
      return;
    }
    const payload = {
      title: name,
      description: description.trim(),
      level,
      parentId: nextParent,
      deadline: deadline || null,
      status,
      progress,
    };
    if (editingId) await db.goals.update(editingId, payload);
    else {
      await db.goals.add({
        id: uid(),
        ...payload,
        createdAt: Date.now(),
      });
    }
    showToast("Saqlandi");
    close();
  }

  async function remove() {
    if (!editingId) return;
    const ok = await confirm({
      title: "Maqsadni o'chirish",
      body: "Ichki maqsadlar yuqoriga ko'tariladi. Vazifalar bog'lanishi uziladi.",
    });
    if (!ok) return;
    const goal = await db.goals.get(editingId);
    await db.transaction("rw", db.goals, db.tasks, db.habits, async () => {
      const children = await db.goals.where("parentId").equals(editingId).toArray();
      await Promise.all(children.map((child) => db.goals.update(child.id, { parentId: goal?.parentId ?? null })));
      const linkedTasks = await db.tasks.where("goalId").equals(editingId).toArray();
      await Promise.all(linkedTasks.map((task) => db.tasks.update(task.id, { goalId: null })));
      const linkedHabits = await db.habits.where("goalId").equals(editingId).toArray();
      await Promise.all(linkedHabits.map((habit) => db.habits.update(habit.id, { goalId: null })));
      await db.goals.delete(editingId);
    });
    showToast("O'chirildi");
    close();
  }

  return (
    <Sheet open={open} onClose={close} title={editingId ? "Maqsad" : "Yangi maqsad"}>
      <div className="grid gap-3 pb-3">
        <Input label="Nom" value={title} onChange={(event) => setTitle(event.target.value)} />
        <Textarea label="Tavsif" value={description} onChange={(event) => setDescription(event.target.value)} />
        <Select label="Daraja" value={level} onChange={(event) => setLevel(event.target.value as GoalLevel)}>
          {LEVELS.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </Select>
        <Select label="Yuqori maqsad" value={parentId} onChange={(event) => setParentId(event.target.value)}>
          <option value="">Yo'q</option>
          {parents.map((goal) => (
            <option key={goal.id} value={goal.id}>
              {goal.title}
            </option>
          ))}
        </Select>
        <Input label="Muddat" type="date" value={deadline} onChange={(event) => setDeadline(event.target.value)} />
        <Select label="Holat" value={status} onChange={(event) => setStatus(event.target.value as GoalStatus)}>
          {(Object.keys(STATUS_LABEL) as GoalStatus[]).map((item) => (
            <option key={item} value={item}>
              {STATUS_LABEL[item]}
            </option>
          ))}
        </Select>
        <label className="text-sm text-dim">
          Qo'lda foiz ({progress}%)
          <input
            type="range"
            min={0}
            max={100}
            value={progress}
            onChange={(event) => setProgress(Number(event.target.value))}
            className="mt-2 w-full accent-[var(--gold)]"
          />
        </label>
        {editingId && (tasks?.length || habits?.length) ? (
          <div className="text-sm text-dim">
            {tasks?.length ? <p>Vazifalar: {tasks.map((task) => task.title).join(", ")}</p> : null}
            {habits?.length ? <p>Odatlar: {habits.map((habit) => habit.name).join(", ")}</p> : null}
          </div>
        ) : null}
        <Button full onClick={() => void save()}>
          Saqlash
        </Button>
        {editingId && (
          <Button variant="danger" full onClick={() => void remove()}>
            O'chirish
          </Button>
        )}
      </div>
      {dialog}
    </Sheet>
  );
}
