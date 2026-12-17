import { useLiveQuery } from "dexie-react-hooks";
import { Check, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { Input, Select } from "@/components/ui/Input";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Sheet } from "@/components/ui/Sheet";
import { Textarea } from "@/components/ui/Textarea";
import { cn } from "@/lib/cn";
import { activeAreas } from "@/lib/life/areas";
import { LEVELS, STATUS_LABEL } from "@/lib/life/constants";
import { db, uid } from "@/lib/life/db";
import { createsCycle, levelIndex, nextLevel, progressOf } from "@/lib/life/progress";
import type { Goal, GoalLevel, GoalStatus, Subtask } from "@/lib/life/types";
import { useGoals } from "@/stores/useGoals";
import { useUi } from "@/stores/useUi";

interface Draft {
  title: string;
  description: string;
  level: GoalLevel;
  parentId: string;
  deadline: string;
  status: GoalStatus;
  progress: number;
  why: string;
  expected: string;
  obstacles: string;
  lessons: string;
  areaId: string;
  milestones: Subtask[];
}

function emptyDraft(level: GoalLevel, parentId: string, areaId = ""): Draft {
  return {
    title: "",
    description: "",
    level,
    parentId,
    deadline: "",
    status: "active",
    progress: 0,
    why: "",
    expected: "",
    obstacles: "",
    lessons: "",
    areaId,
    milestones: [],
  };
}

function fromGoal(goal: Goal): Draft {
  return {
    title: goal.title,
    description: goal.description,
    level: goal.level,
    parentId: goal.parentId ?? "",
    deadline: goal.deadline ?? "",
    status: goal.status,
    progress: goal.progress,
    why: goal.why ?? "",
    expected: goal.expected ?? "",
    obstacles: goal.obstacles ?? "",
    lessons: goal.lessons ?? "",
    areaId: goal.areaId ?? "",
    milestones: goal.milestones ?? [],
  };
}

export function GoalSheet() {
  const open = useGoals((state) => state.editorOpen);
  const editingId = useGoals((state) => state.editingId);
  const parentForNew = useGoals((state) => state.parentForNew);
  const levelForNew = useGoals((state) => state.levelForNew);
  const close = useGoals((state) => state.closeEditor);
  const showToast = useUi((state) => state.showToast);
  const openTask = useUi((state) => state.openTask);
  const goals = useLiveQuery(() => db.goals.toArray(), [], []);
  const areas = useLiveQuery(() => db.areas.toArray(), [], []);
  const allTasks = useLiveQuery(() => db.tasks.toArray(), [], []);
  const tasks = (allTasks ?? []).filter((task) => editingId && task.goalId === editingId);
  const habits = useLiveQuery(
    () => (editingId ? db.habits.where("goalId").equals(editingId).toArray() : []),
    [editingId],
    [],
  );
  const [draft, setDraft] = useState<Draft>(emptyDraft("year", ""));
  const [step, setStep] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  const [details, setDetails] = useState(false);
  const { confirm, dialog } = useConfirm();

  useEffect(() => {
    if (!open) return;
    let cancel = false;
    void (async () => {
      const all = await db.goals.toArray();
      if (cancel) return;
      setStep("");
      setTaskTitle("");
      if (editingId) {
        const goal = all.find((item) => item.id === editingId);
        if (!goal) return;
        setDraft(fromGoal(goal));
        setDetails(Boolean(goal.why || goal.expected || goal.obstacles || goal.lessons));
        return;
      }
      const parent = all.find((goal) => goal.id === parentForNew);
      const level = levelForNew ?? (parent ? (nextLevel(parent.level) ?? "day") : "year");
      setDraft(emptyDraft(level, parent?.id ?? "", parent?.areaId ?? ""));
      setDetails(true);
    })();
    return () => {
      cancel = true;
    };
  }, [open, editingId, parentForNew, levelForNew]);

  const set = (patch: Partial<Draft>) => setDraft((current) => ({ ...current, ...patch }));

  const parents = (goals ?? []).filter((goal) => {
    if (editingId && goal.id === editingId) return false;
    if (levelIndex(goal.level) >= levelIndex(draft.level)) return false;
    if (editingId && createsCycle(goals ?? [], editingId, goal.id)) return false;
    return true;
  });

  const current = editingId ? (goals ?? []).find((goal) => goal.id === editingId) : undefined;
  const computed = current ? progressOf(current, goals ?? [], allTasks ?? []) : 0;
  const children = (goals ?? []).filter((goal) => editingId && goal.parentId === editingId);
  const msDone = draft.milestones.filter((item) => item.done).length;
  const autoProgress = children.length > 0 || tasks.length > 0;

  async function persist(): Promise<string | null> {
    const name = draft.title.trim();
    if (!name) {
      showToast("Nom kerak");
      return null;
    }
    const nextParent = draft.parentId || null;
    if (editingId && createsCycle(goals ?? [], editingId, nextParent)) {
      showToast("Bu bog'lanish aylanma");
      return null;
    }
    const milestoneProgress = draft.milestones.length ? Math.round((msDone / draft.milestones.length) * 100) : draft.progress;
    const payload = {
      title: name,
      description: draft.description.trim(),
      level: draft.level,
      parentId: nextParent,
      deadline: draft.deadline || null,
      status: draft.status,
      progress: draft.milestones.length ? milestoneProgress : draft.progress,
      why: draft.why.trim(),
      expected: draft.expected.trim(),
      obstacles: draft.obstacles.trim(),
      lessons: draft.lessons.trim(),
      areaId: draft.areaId || null,
      milestones: draft.milestones,
      completedAt: draft.status === "done" ? (current?.completedAt ?? Date.now()) : null,
    };
    if (editingId) {
      await db.goals.update(editingId, payload);
      return editingId;
    }
    const id = uid();
    await db.goals.add({ id, ...payload, createdAt: Date.now() });
    return id;
  }

  async function save() {
    const id = await persist();
    if (!id) return;
    showToast("Saqlandi");
    close();
  }

  async function addTask() {
    const title = taskTitle.trim();
    if (!title || !editingId) return;
    await db.tasks.add({
      id: uid(),
      title,
      note: "",
      done: false,
      priority: 2,
      dueDate: null,
      goalId: editingId,
      areaId: draft.areaId || null,
      createdAt: Date.now(),
      completedAt: null,
      subtasks: [],
    });
    setTaskTitle("");
    showToast("Vazifa qo'shildi");
  }

  async function remove() {
    if (!editingId) return;
    const ok = await confirm({
      title: "Maqsadni o'chirish",
      body: "Ichki maqsadlar yuqoriga ko'tariladi. Vazifalar o'chmaydi — faqat bog'lanish uziladi.",
    });
    if (!ok) return;
    const goal = await db.goals.get(editingId);
    await db.transaction("rw", db.goals, db.tasks, db.habits, async () => {
      const kids = await db.goals.where("parentId").equals(editingId).toArray();
      await Promise.all(kids.map((child) => db.goals.update(child.id, { parentId: goal?.parentId ?? null })));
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
        <Input label="Maqsad nomi" value={draft.title} autoFocus={!editingId} onChange={(event) => set({ title: event.target.value })} />
        <div className="grid grid-cols-2 gap-2">
          <Select label="Daraja" value={draft.level} onChange={(event) => set({ level: event.target.value as GoalLevel })}>
            {LEVELS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </Select>
          <Input label="Muddat" type="date" value={draft.deadline} onChange={(event) => set({ deadline: event.target.value })} />
        </div>
        <Select label="Yuqori maqsad" value={draft.parentId} onChange={(event) => set({ parentId: event.target.value })}>
          <option value="">Yo'q</option>
          {parents.map((goal) => (
            <option key={goal.id} value={goal.id}>
              {LEVELS.find((level) => level.id === goal.level)?.label} · {goal.title}
            </option>
          ))}
        </Select>
        <div className="grid grid-cols-2 gap-2">
          <Select label="Hayot sohasi" value={draft.areaId} onChange={(event) => set({ areaId: event.target.value })}>
            <option value="">Tanlanmagan</option>
            {activeAreas(areas ?? []).map((area) => (
              <option key={area.id} value={area.id}>
                {area.name}
              </option>
            ))}
          </Select>
          <Select label="Holat" value={draft.status} onChange={(event) => set({ status: event.target.value as GoalStatus })}>
            {(Object.keys(STATUS_LABEL) as GoalStatus[]).map((item) => (
              <option key={item} value={item}>
                {STATUS_LABEL[item]}
              </option>
            ))}
          </Select>
        </div>

        <button type="button" onClick={() => setDetails(!details)} className="min-h-11 text-left text-sm text-gold">
          {details ? "Tafsilotlarni yig'ish" : "Sabab, natija, to'siq va xulosalar"}
        </button>
        {details && (
          <div className="grid gap-3">
            <Textarea label="Sababi — nega bu men uchun muhim?" className="min-h-20" value={draft.why} onChange={(event) => set({ why: event.target.value })} />
            <Textarea label="Kutilayotgan natija" className="min-h-20" value={draft.expected} onChange={(event) => set({ expected: event.target.value })} />
            <Textarea label="To'siqlar" className="min-h-20" value={draft.obstacles} onChange={(event) => set({ obstacles: event.target.value })} />
            <Textarea label="Xulosalar" className="min-h-20" value={draft.lessons} onChange={(event) => set({ lessons: event.target.value })} />
            <Textarea label="Qo'shimcha tavsif" className="min-h-20" value={draft.description} onChange={(event) => set({ description: event.target.value })} />
          </div>
        )}

        <div className="grid gap-2 rounded-card border border-line p-3">
          <div className="flex items-baseline justify-between">
            <p className="font-serif text-xl">Kichik bosqichlar</p>
            {draft.milestones.length > 0 && (
              <span className="text-xs text-dim tabular-nums">
                {msDone}/{draft.milestones.length}
              </span>
            )}
          </div>
          <ul className="grid gap-1">
            {draft.milestones.map((item) => (
              <li key={item.id} className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label={item.done ? "Qaytarish" : "Bajarildi"}
                  onClick={() => set({ milestones: draft.milestones.map((row) => (row.id === item.id ? { ...row, done: !row.done } : row)) })}
                  className="grid size-11 place-items-center"
                >
                  <span className={cn("grid size-5 place-items-center rounded-full border border-gold", item.done && "bg-gold text-ink")}>
                    {item.done && <Check className="size-3.5" />}
                  </span>
                </button>
                <span className={cn("min-w-0 flex-1 text-sm", item.done && "text-dim line-through")}>{item.title}</span>
                <button
                  type="button"
                  aria-label="O'chirish"
                  onClick={() => set({ milestones: draft.milestones.filter((row) => row.id !== item.id) })}
                  className="grid size-11 place-items-center text-dim"
                >
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
          </ul>
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              const title = step.trim();
              if (!title) return;
              set({ milestones: [...draft.milestones, { id: uid(), title, done: false }] });
              setStep("");
            }}
          >
            <input
              value={step}
              onChange={(event) => setStep(event.target.value)}
              placeholder="Yangi bosqich"
              aria-label="Yangi bosqich"
              className="min-h-11 min-w-0 flex-1 rounded-btn border border-line bg-surface-2 px-3 outline-none focus:border-gold"
            />
            <button type="submit" aria-label="Bosqich qo'shish" className="grid size-11 place-items-center rounded-btn bg-gold text-ink">
              <Plus className="size-5" />
            </button>
          </form>
        </div>

        {editingId && (
          <div className="grid gap-2 rounded-card border border-line p-3">
            <div className="flex items-baseline justify-between">
              <p className="font-serif text-xl">Bog'langan vazifalar</p>
              <span className="text-xs text-dim tabular-nums">
                {tasks.filter((task) => task.done).length}/{tasks.length}
              </span>
            </div>
            {tasks.length === 0 && <p className="text-sm text-dim">Maqsadni bugungi harakatga aylantir: birinchi vazifani qo'sh.</p>}
            <ul className="grid gap-1">
              {tasks.map((task) => (
                <li key={task.id}>
                  <button type="button" onClick={() => openTask(task.id)} className={cn("min-h-10 w-full truncate text-left text-sm", task.done && "text-dim line-through")}>
                    {task.title}
                  </button>
                </li>
              ))}
            </ul>
            <form
              className="flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                void addTask();
              }}
            >
              <input
                value={taskTitle}
                onChange={(event) => setTaskTitle(event.target.value)}
                placeholder="Yangi vazifa"
                aria-label="Yangi vazifa"
                className="min-h-11 min-w-0 flex-1 rounded-btn border border-line bg-surface-2 px-3 outline-none focus:border-gold"
              />
              <button type="submit" aria-label="Vazifa qo'shish" className="grid size-11 place-items-center rounded-btn bg-gold text-ink">
                <Plus className="size-5" />
              </button>
            </form>
            {(habits ?? []).length > 0 && <p className="text-xs text-dim">Odatlar: {(habits ?? []).map((habit) => habit.name).join(", ")}</p>}
            {children.length > 0 && <p className="text-xs text-dim">Ichki maqsadlar: {children.map((goal) => goal.title).join(", ")}</p>}
          </div>
        )}

        {editingId && autoProgress ? (
          <div>
            <p className="mb-1 text-sm text-dim">Jarayon (ichki maqsad va vazifalardan): {computed}%</p>
            <ProgressBar value={computed} />
          </div>
        ) : draft.milestones.length ? (
          <div>
            <p className="mb-1 text-sm text-dim">Jarayon (bosqichlardan): {Math.round((msDone / draft.milestones.length) * 100)}%</p>
            <ProgressBar value={(msDone / draft.milestones.length) * 100} />
          </div>
        ) : (
          <label className="text-sm text-dim">
            Qo'lda foiz ({draft.progress}%)
            <input
              type="range"
              min={0}
              max={100}
              value={draft.progress}
              onChange={(event) => set({ progress: Number(event.target.value) })}
              className="mt-2 w-full accent-[var(--gold)]"
            />
          </label>
        )}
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
