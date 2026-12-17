import { useLiveQuery } from "dexie-react-hooks";
import { Plus, Scale } from "lucide-react";
import { useState } from "react";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Select } from "@/components/ui/Input";
import { Sheet } from "@/components/ui/Sheet";
import { Textarea } from "@/components/ui/Textarea";
import { cn } from "@/lib/cn";
import { activeAreas } from "@/lib/life/areas";
import { db, uid } from "@/lib/life/db";
import { addISO, formatShort, todayISO } from "@/lib/life/date";
import type { Decision } from "@/lib/life/types";
import { useUi } from "@/stores/useUi";

type Filter = "all" | "open" | "due" | "reviewed";

export function blankDecision(): Decision {
  const today = todayISO();
  return {
    id: "",
    title: "",
    reason: "",
    options: "",
    expected: "",
    date: today,
    outcome: "",
    lesson: "",
    areaId: null,
    reviewAt: addISO(today, 90),
    status: "open",
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export function DecisionsPage() {
  const rows = useLiveQuery(() => db.decisions.orderBy("date").reverse().toArray(), []);
  const areas = useLiveQuery(() => db.areas.toArray(), [], []);
  const [filter, setFilter] = useState<Filter>("all");
  const [editing, setEditing] = useState<Decision | null>(null);
  const showToast = useUi((state) => state.showToast);
  const { confirm, dialog } = useConfirm();
  const today = todayISO();
  const isDue = (row: Decision) => row.status === "open" && Boolean(row.reviewAt && row.reviewAt <= today);
  const list = (rows ?? []).filter((row) =>
    filter === "all" ? true : filter === "due" ? isDue(row) : row.status === filter,
  );
  const areaName = (id: string | null) => (areas ?? []).find((area) => area.id === id)?.name;

  async function save() {
    if (!editing) return;
    const title = editing.title.trim();
    if (!title) return showToast("Qaror mazmuni kerak");
    const status = editing.outcome.trim() && editing.lesson.trim() ? "reviewed" : editing.status;
    await db.decisions.put({ ...editing, title, status, id: editing.id || uid(), updatedAt: Date.now() });
    setEditing(null);
    showToast("Saqlandi");
  }

  async function remove() {
    if (!editing?.id) return;
    const ok = await confirm({ title: "Qarorni o'chirish", body: "Bu qaror va uning tahlili o'chadi." });
    if (!ok) return;
    await db.decisions.delete(editing.id);
    setEditing(null);
  }

  return (
    <div>
      <Header title="Qarorlar" back />
      <div className="grid gap-4 px-4 pb-8">
        <p className="text-sm text-dim">
          Muhim qarorni sabablari bilan yoz. Keyinroq natijasini qayta ko'rib, saboq chiqarasan — xotira emas, dalil qoladi.
        </p>
        <Button onClick={() => setEditing(blankDecision())}>
          <Plus className="size-4" />
          Qaror yozish
        </Button>
        {(rows ?? []).length > 0 && (
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["all", "Hammasi"],
                ["open", "Ochiq"],
                ["due", "Qayta ko'rish vaqti"],
                ["reviewed", "Tahlil qilingan"],
              ] as const
            ).map(([id, label]) => (
              <Chip key={id} active={filter === id} onClick={() => setFilter(id)}>
                {label}
              </Chip>
            ))}
          </div>
        )}
        {rows && rows.length === 0 && (
          <EmptyState icon={Scale} title="Qarorlar jurnali bo'sh" text="Yaqinda qabul qilgan muhim qaroringdan boshla: o'qish, ish, ko'chish." />
        )}
        <ul className="grid gap-2">
          {list.map((row) => (
            <li key={row.id}>
              <button
                type="button"
                onClick={() => setEditing(row)}
                className="w-full rounded-card border border-line bg-surface p-3 text-left transition duration-200 hover:shadow-gold"
              >
                <p className="font-medium">{row.title}</p>
                {row.reason && <p className="mt-1 line-clamp-2 text-sm text-dim">{row.reason}</p>}
                <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-dim">
                  <span>{formatShort(row.date)}</span>
                  {areaName(row.areaId) && <span>{areaName(row.areaId)}</span>}
                  <span className={cn(isDue(row) && "text-gold", row.status === "reviewed" && "text-success")}>
                    {row.status === "reviewed" ? "Tahlil qilingan" : isDue(row) ? "Qayta ko'rish vaqti keldi" : row.reviewAt ? `Qayta ko'rish: ${formatShort(row.reviewAt)}` : "Ochiq"}
                  </span>
                </p>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <Sheet open={editing !== null} onClose={() => setEditing(null)} title={editing?.id ? "Qaror" : "Yangi qaror"}>
        {editing && (
          <form
            className="grid gap-3 pb-2"
            onSubmit={(event) => {
              event.preventDefault();
              void save();
            }}
          >
            <Input label="Qaror mazmuni" value={editing.title} autoFocus={!editing.id} onChange={(event) => setEditing({ ...editing, title: event.target.value })} />
            <Textarea label="Sababi — nega shunday qaror qildim?" value={editing.reason} onChange={(event) => setEditing({ ...editing, reason: event.target.value })} />
            <Textarea label="Qanday variantlar bor edi?" value={editing.options} onChange={(event) => setEditing({ ...editing, options: event.target.value })} />
            <Textarea label="Kutilayotgan natija" value={editing.expected} onChange={(event) => setEditing({ ...editing, expected: event.target.value })} />
            <div className="grid grid-cols-2 gap-2">
              <Input label="Qaror sanasi" type="date" value={editing.date} onChange={(event) => setEditing({ ...editing, date: event.target.value || todayISO() })} />
              <Input label="Qayta ko'rish sanasi" type="date" value={editing.reviewAt ?? ""} onChange={(event) => setEditing({ ...editing, reviewAt: event.target.value || null })} />
            </div>
            <Select label="Hayot sohasi" value={editing.areaId ?? ""} onChange={(event) => setEditing({ ...editing, areaId: event.target.value || null })}>
              <option value="">Tanlanmagan</option>
              {activeAreas(areas ?? []).map((area) => (
                <option key={area.id} value={area.id}>
                  {area.name}
                </option>
              ))}
            </Select>
            <div className="mt-2 border-t border-line pt-3">
              <p className="mb-2 text-xs tracking-widest text-gold uppercase">Keyinroq to'ldiriladi</p>
              <div className="grid gap-3">
                <Textarea label="Haqiqiy natija" value={editing.outcome} onChange={(event) => setEditing({ ...editing, outcome: event.target.value })} />
                <Textarea label="Olingan saboq" value={editing.lesson} onChange={(event) => setEditing({ ...editing, lesson: event.target.value })} />
              </div>
            </div>
            <Button type="submit" full>
              Saqlash
            </Button>
            {editing.id && (
              <Button variant="danger" full onClick={() => void remove()}>
                O'chirish
              </Button>
            )}
          </form>
        )}
      </Sheet>
      {dialog}
    </div>
  );
}
