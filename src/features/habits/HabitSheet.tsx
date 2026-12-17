import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { Input, Select } from "@/components/ui/Input";
import { Sheet } from "@/components/ui/Sheet";
import { HABIT_COLORS } from "@/lib/life/constants";
import { db, habitLogId, uid } from "@/lib/life/db";
import { HABIT_ICON_LABELS, habitIcon } from "@/lib/life/icons";
import { habitInsight, loggedDates, streakFor } from "@/lib/life/streaks";
import { HabitMonth } from "@/features/habits/HabitMonth";
import { cn } from "@/lib/cn";
import { todayISO } from "@/lib/life/date";
import { useUi } from "@/stores/useUi";
import { HabitHeatmap } from "@/features/habits/HabitHeatmap";

export function HabitSheet() {
  const composer = useUi((state) => state.composer);
  const close = useUi((state) => state.closeComposer);
  const showToast = useUi((state) => state.showToast);
  const open = composer?.kind === "habit";
  const habitId = open ? composer.id : undefined;
  const goals = useLiveQuery(() => db.goals.toArray(), [], []);
  const logs = useLiveQuery(
    () => (habitId ? db.habitLogs.where("habitId").equals(habitId).toArray() : []),
    [habitId],
    [],
  );
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("flame");
  const [color, setColor] = useState(HABIT_COLORS[0]);
  const [target, setTarget] = useState(5);
  const [goalId, setGoalId] = useState("");
  const [days, setDays] = useState<number[]>([]);
  const [remindAt, setRemindAt] = useState("");
  const [areaId, setAreaId] = useState("");
  const [createdAt, setCreatedAt] = useState(Date.now());
  const [view, setView] = useState<"month" | "heat">("month");
  const areas = useLiveQuery(() => db.areas.toArray(), [], []);
  const { confirm, dialog } = useConfirm();

  useEffect(() => {
    if (!open) return;
    if (!habitId) {
      setName("");
      setIcon("flame");
      setColor(HABIT_COLORS[0]);
      setTarget(5);
      setGoalId("");
      setDays([]);
      setRemindAt("");
      setAreaId("");
      setCreatedAt(Date.now());
      return;
    }
    void db.habits.get(habitId).then((habit) => {
      if (!habit) return;
      setName(habit.name);
      setIcon(habit.icon);
      setColor(habit.color);
      setTarget(habit.target);
      setGoalId(habit.goalId ?? "");
      setDays(habit.days ?? []);
      setRemindAt(habit.remindAt ?? "");
      setAreaId(habit.areaId ?? "");
      setCreatedAt(habit.createdAt);
    });
  }, [open, habitId]);

  const dates = useMemo(() => loggedDates(logs ?? []), [logs]);
  const stats = useMemo(() => {
    const insight = habitInsight({ target, days, createdAt }, dates);
    return { ...insight, streak: streakFor(dates) };
  }, [dates, target, days, createdAt]);
  const weeklyGoal = days.length > 0 ? days.length : target;

  async function save() {
    const title = name.trim();
    if (!title) {
      showToast("Nom kerak");
      return;
    }
    const payload = {
      name: title,
      icon,
      color,
      goalId: goalId || null,
      days: [...days].sort((a, b) => a - b),
      remindAt: remindAt || null,
      areaId: areaId || null,
      target: days.length > 0 ? days.length : target,
    };
    if (habitId) await db.habits.update(habitId, payload);
    else {
      await db.habits.add({
        id: uid(),
        ...payload,
        createdAt: Date.now(),
        archived: false,
      });
    }
    showToast("Saqlandi");
    close();
  }

  async function remove() {
    if (!habitId) return;
    const ok = await confirm({
      title: "Odatni o'chirish",
      body: "Odat va uning belgilari o'chadi.",
    });
    if (!ok) return;
    await db.transaction("rw", db.habits, db.habitLogs, async () => {
      await db.habitLogs.where("habitId").equals(habitId).delete();
      await db.habits.delete(habitId);
    });
    showToast("O'chirildi");
    close();
  }

  async function toggleDate(date: string) {
    if (!habitId) return;
    const id = habitLogId(habitId, date);
    const existing = await db.habitLogs.get(id);
    if (existing) await db.habitLogs.delete(id);
    else await db.habitLogs.add({ id, habitId, date, value: 1, note: "" });
    showToast("Saqlandi");
  }

  return (
    <Sheet open={open} onClose={close} title={habitId ? "Odat" : "Yangi odat"}>
      <div className="grid gap-3 pb-3">
        {habitId && (
          <>
            <div className="grid grid-cols-3 gap-2 text-center">
              <Stat label="Bu hafta" value={`${stats.weekCount}/${weeklyGoal}`} />
              <Stat label={`${stats.window} kun izchillik`} value={`${stats.consistency}%`} />
              <Stat label="Haftalar ketma-ket" value={`${stats.weekStreak}`} />
            </div>
            <p className="rounded-btn bg-surface-2 p-3 text-sm">{stats.message}</p>
            {stats.streak > 1 && <p className="-mt-1 text-xs text-dim">Kunlik seriya: {stats.streak} kun. Uzilsa ham izchillik foizi saqlanadi.</p>}
            <div className="flex gap-2">
              <button type="button" onClick={() => setView("month")} className={cn("min-h-9 rounded-full px-3 text-sm", view === "month" ? "bg-gold text-ink" : "text-dim")}>
                Oylik kalendar
              </button>
              <button type="button" onClick={() => setView("heat")} className={cn("min-h-9 rounded-full px-3 text-sm", view === "heat" ? "bg-gold text-ink" : "text-dim")}>
                12 hafta
              </button>
            </div>
            {view === "month" ? (
              <HabitMonth dates={dates} days={days} color={color} onToggle={(date) => void toggleDate(date)} />
            ) : (
              <HabitHeatmap logs={logs ?? []} onToggle={(date) => void toggleDate(date)} />
            )}
          </>
        )}
        <Input label="Nom" value={name} onChange={(event) => setName(event.target.value)} />
        <div>
          <p className="mb-1.5 text-sm text-dim">Belgi</p>
          <div className="grid grid-cols-4 gap-2">
            {Object.entries(HABIT_ICON_LABELS).map(([key, label]) => {
              const Icon = habitIcon(key);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setIcon(key)}
                  className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-btn border text-xs ${
                    icon === key ? "border-gold text-gold" : "border-line text-dim"
                  }`}
                >
                  <Icon className="size-4" />
                  {label}
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <p className="mb-1.5 text-sm text-dim">Rang</p>
          <div className="flex gap-2">
            {HABIT_COLORS.map((item) => (
              <button
                key={item}
                type="button"
                aria-label={item}
                onClick={() => setColor(item)}
                className={`size-11 rounded-full border-2 ${color === item ? "border-text" : "border-transparent"}`}
                style={{ background: item }}
              />
            ))}
          </div>
        </div>
        <div>
          <p className="mb-1.5 text-sm text-dim">Qaysi kunlari? (tanlanmasa — istalgan kun)</p>
          <div className="grid grid-cols-7 gap-1">
            {["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"].map((label, index) => {
              const on = days.includes(index);
              return (
                <button
                  key={label}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setDays(on ? days.filter((day) => day !== index) : [...days, index])}
                  className={cn("min-h-11 rounded-btn border text-xs", on ? "border-gold bg-gold text-ink" : "border-line text-dim")}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
        {days.length === 0 && (<Select
          label="Haftalik maqsad"
          value={String(target)}
          onChange={(event) => setTarget(Number(event.target.value))}
        >
          {[1, 2, 3, 4, 5, 6, 7].map((value) => (
            <option key={value} value={value}>
              Haftada {value} kun
            </option>
          ))}
        </Select>)}
        <div className="grid grid-cols-2 gap-2">
          <Input label="Eslatma vaqti" type="time" value={remindAt} onChange={(event) => setRemindAt(event.target.value)} />
          <Select label="Hayot sohasi" value={areaId} onChange={(event) => setAreaId(event.target.value)}>
            <option value="">Tanlanmagan</option>
            {(areas ?? [])
              .filter((area) => !area.archived)
              .map((area) => (
                <option key={area.id} value={area.id}>
                  {area.name}
                </option>
              ))}
          </Select>
        </div>
        <Select label="Maqsad" value={goalId} onChange={(event) => setGoalId(event.target.value)}>
          <option value="">Bog'lanmagan</option>
          {goals?.map((goal) => (
            <option key={goal.id} value={goal.id}>
              {goal.title}
            </option>
          ))}
        </Select>
        <Button full onClick={() => void save()}>
          Saqlash
        </Button>
        {habitId && (
          <Button variant="danger" full onClick={() => void remove()}>
            O'chirish
          </Button>
        )}
      </div>
      {dialog}
    </Sheet>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-btn bg-surface-2 px-2 py-3">
      <p className="font-serif text-2xl text-gold">{value}</p>
      <p className="text-xs text-dim">{label}</p>
    </div>
  );
}

export function HabitCheckSheet() {
  const composer = useUi((state) => state.composer);
  const close = useUi((state) => state.closeComposer);
  const showToast = useUi((state) => state.showToast);
  const open = composer?.kind === "habits";
  const today = todayISO();
  const habits = useLiveQuery(() => db.habits.filter((habit) => !habit.archived).toArray(), [], []);
  const logs = useLiveQuery(() => db.habitLogs.where("date").equals(today).toArray(), [today], []);
  const done = new Set((logs ?? []).filter((log) => log.value > 0).map((log) => log.habitId));

  async function toggle(habitId: string) {
    const id = habitLogId(habitId, today);
    if (done.has(habitId)) await db.habitLogs.delete(id);
    else await db.habitLogs.add({ id, habitId, date: today, value: 1, note: "" });
    showToast("Saqlandi");
  }

  return (
    <Sheet open={open} onClose={close} title="Bugungi odatlar">
      <div className="grid gap-2 pb-3">
        {habits?.length === 0 && <p className="text-sm text-dim">Avval odat qo'shing.</p>}
        {habits?.map((habit) => {
          const Icon = habitIcon(habit.icon);
          const active = done.has(habit.id);
          return (
            <button
              key={habit.id}
              type="button"
              onClick={() => void toggle(habit.id)}
              className={`flex min-h-14 items-center gap-3 rounded-card border px-3 text-left ${
                active ? "border-gold bg-surface-2" : "border-line"
              }`}
            >
              <Icon className="size-5" style={{ color: habit.color }} />
              <span className="flex-1">{habit.name}</span>
              <span className="text-sm text-dim">{active ? "Bo'ldi" : "Belgila"}</span>
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}
