import { useLiveQuery } from "dexie-react-hooks";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { Sheet } from "@/components/ui/Sheet";
import { Textarea } from "@/components/ui/Textarea";
import { cn } from "@/lib/cn";
import { AREA_COLORS, AREA_ICONS, AREA_ICON_LABELS } from "@/lib/life/areas";
import { db, uid } from "@/lib/life/db";
import type { LifeArea } from "@/lib/life/types";
import { useUi } from "@/stores/useUi";

export function blankArea(order: number): LifeArea {
  return {
    id: "",
    name: "",
    icon: "sprout",
    color: AREA_COLORS[order % AREA_COLORS.length],
    order,
    current: "",
    desired: "",
    goal: "",
    nextStep: "",
    score: 0,
    archived: false,
    updatedAt: Date.now(),
  };
}

export function AreaSheet({ area, onClose }: { area: LifeArea | null; onClose: () => void }) {
  const [draft, setDraft] = useState<LifeArea | null>(area);
  const showToast = useUi((state) => state.showToast);
  const { confirm, dialog } = useConfirm();
  const linked = useLiveQuery(
    async () => {
      if (!area?.id) return null;
      const [goals, tasks, decisions] = await Promise.all([
        db.goals.filter((goal) => goal.areaId === area.id).count(),
        db.tasks.filter((task) => task.areaId === area.id && !task.done).count(),
        db.decisions.where("areaId").equals(area.id).count(),
      ]);
      return { goals, tasks, decisions };
    },
    [area?.id],
  );

  useEffect(() => setDraft(area), [area]);

  async function save() {
    if (!draft) return;
    const name = draft.name.trim();
    if (!name) return showToast("Soha nomi kerak");
    await db.areas.put({ ...draft, name, id: draft.id || uid(), updatedAt: Date.now() });
    showToast("Saqlandi");
    onClose();
  }

  async function archive() {
    if (!draft?.id) return;
    await db.areas.update(draft.id, { archived: !draft.archived, updatedAt: Date.now() });
    showToast(draft.archived ? "Qaytarildi" : "Arxivlandi");
    onClose();
  }

  async function remove() {
    if (!draft?.id) return;
    const ok = await confirm({
      title: "Sohani o'chirish",
      body: "Soha o'chadi. Unga bog'langan maqsad va vazifalar o'chmaydi — faqat bog'lanish uziladi.",
    });
    if (!ok) return;
    const id = draft.id;
    await db.transaction("rw", [db.areas, db.goals, db.tasks, db.decisions, db.habits], async () => {
      await db.goals.filter((row) => row.areaId === id).modify({ areaId: null });
      await db.tasks.filter((row) => row.areaId === id).modify({ areaId: null });
      await db.habits.filter((row) => row.areaId === id).modify({ areaId: null });
      await db.decisions.where("areaId").equals(id).modify({ areaId: null });
      await db.areas.delete(id);
    });
    showToast("O'chirildi");
    onClose();
  }

  return (
    <Sheet open={area !== null} onClose={onClose} title={area?.id ? area.name || "Soha" : "Yangi soha"}>
      {draft && (
        <form
          className="grid gap-3 pb-2"
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <Input label="Soha nomi" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
          <div>
            <p className="mb-1.5 text-sm text-dim">Belgi</p>
            <div className="flex flex-wrap gap-2">
              {Object.entries(AREA_ICONS).map(([key, Icon]) => (
                <button
                  key={key}
                  type="button"
                  aria-label={AREA_ICON_LABELS[key]}
                  aria-pressed={draft.icon === key}
                  onClick={() => setDraft({ ...draft, icon: key })}
                  className={cn(
                    "grid size-11 place-items-center rounded-btn border",
                    draft.icon === key ? "border-gold text-gold" : "border-line text-dim",
                  )}
                >
                  <Icon className="size-5" />
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-sm text-dim">Rang</p>
            <div className="flex flex-wrap gap-2">
              {AREA_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={`Rang ${color}`}
                  aria-pressed={draft.color === color}
                  onClick={() => setDraft({ ...draft, color })}
                  className={cn("size-9 rounded-full border-2", draft.color === color ? "border-text" : "border-transparent")}
                  style={{ background: color }}
                />
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-sm text-dim">O'zimni qanday baholayman (1–10)</p>
            <div className="grid grid-cols-10 gap-1">
              {Array.from({ length: 10 }, (_, index) => index + 1).map((score) => (
                <button
                  key={score}
                  type="button"
                  aria-label={`${score} ball`}
                  aria-pressed={draft.score === score}
                  onClick={() => setDraft({ ...draft, score: draft.score === score ? 0 : score })}
                  className={cn(
                    "grid h-10 place-items-center rounded-[8px] border text-sm tabular-nums",
                    score <= draft.score ? "border-gold bg-gold/80 text-ink" : "border-line text-dim",
                  )}
                >
                  {score}
                </button>
              ))}
            </div>
            <p className="mt-1 text-xs text-dim">Bu faqat sening halol baholashing — tizim uni o'zgartirmaydi.</p>
          </div>
          <Textarea label="Hozirgi holat" value={draft.current} onChange={(event) => setDraft({ ...draft, current: event.target.value })} />
          <Textarea label="Istalgan natija" value={draft.desired} onChange={(event) => setDraft({ ...draft, desired: event.target.value })} />
          <Input label="Maqsad" value={draft.goal} onChange={(event) => setDraft({ ...draft, goal: event.target.value })} />
          <Input label="Keyingi qadam" value={draft.nextStep} onChange={(event) => setDraft({ ...draft, nextStep: event.target.value })} />
          {linked && (
            <p className="text-xs text-dim">
              Bog'langan: {linked.goals} maqsad · {linked.tasks} ochiq vazifa · {linked.decisions} qaror.{" "}
              <Link to="/goals" className="text-gold">
                Maqsadlar
              </Link>
            </p>
          )}
          <Button type="submit" full>
            Saqlash
          </Button>
          {draft.id && (
            <div className="grid grid-cols-2 gap-2">
              <Button variant="ghost" onClick={() => void archive()}>
                {draft.archived ? "Arxivdan qaytarish" : "Arxivlash"}
              </Button>
              <Button variant="danger" onClick={() => void remove()}>
                O'chirish
              </Button>
            </div>
          )}
        </form>
      )}
      {dialog}
    </Sheet>
  );
}
