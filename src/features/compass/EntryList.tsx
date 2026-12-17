import { useLiveQuery } from "dexie-react-hooks";
import { ArrowDown, ArrowUp, Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { Sheet } from "@/components/ui/Sheet";
import { Textarea } from "@/components/ui/Textarea";
import { db, uid } from "@/lib/life/db";
import type { CompassEntry, CompassKind } from "@/lib/life/types";
import { useUi } from "@/stores/useUi";

/** Ordered list of compass entries (values, priorities, phases). */
export function EntryList({
  kind,
  itemLabel,
  titleLabel,
  noteLabel,
  limit,
  numbered,
  empty,
  withYears,
}: {
  kind: Extract<CompassKind, "value" | "priority" | "phase">;
  itemLabel: string;
  titleLabel: string;
  noteLabel: string;
  limit?: number;
  numbered?: boolean;
  empty: string;
  withYears?: boolean;
}) {
  const rows = useLiveQuery(() => db.compass.where("kind").equals(kind).sortBy("order"), [kind]);
  const [editing, setEditing] = useState<CompassEntry | null>(null);
  const showToast = useUi((state) => state.showToast);
  const { confirm, dialog } = useConfirm();
  const list = rows ?? [];
  const full = limit !== undefined && list.length >= limit;

  function startNew() {
    const last = list[list.length - 1];
    setEditing({
      id: "",
      kind,
      title: "",
      note: "",
      order: list.length ? Math.max(...list.map((row) => row.order)) + 1 : 0,
      fromYear: withYears ? Math.min(15, (last?.toYear ?? 0) + 1) : undefined,
      toYear: withYears ? Math.min(15, (last?.toYear ?? 0) + 3) : undefined,
      updatedAt: Date.now(),
    });
  }

  async function save() {
    if (!editing) return;
    const title = editing.title.trim();
    if (!title) return showToast(`${titleLabel} kerak`);
    if (withYears && (editing.fromYear ?? 1) > (editing.toYear ?? 15)) return showToast("Yillar oralig'i noto'g'ri");
    await db.compass.put({ ...editing, title, id: editing.id || uid(), updatedAt: Date.now() });
    setEditing(null);
    showToast("Saqlandi");
  }

  async function remove() {
    if (!editing?.id) return;
    const ok = await confirm({ title: `${itemLabel}ni o'chirish`, body: "Bu yozuv o'chadi." });
    if (!ok) return;
    await db.compass.delete(editing.id);
    setEditing(null);
  }

  async function move(index: number, step: -1 | 1) {
    const other = list[index + step];
    const current = list[index];
    if (!other || !current) return;
    await db.transaction("rw", db.compass, async () => {
      await db.compass.update(current.id, { order: other.order });
      await db.compass.update(other.id, { order: current.order });
    });
  }

  return (
    <div className="grid gap-2">
      {rows && list.length === 0 && <p className="text-sm text-dim">{empty}</p>}
      <ol className="grid gap-2">
        {list.map((row, index) => (
          <li key={row.id} className="flex items-stretch gap-1 rounded-btn border border-line bg-surface">
            <button type="button" onClick={() => setEditing(row)} className="min-w-0 flex-1 px-3 py-2.5 text-left">
              <p className="font-medium">
                {numbered && <span className="mr-2 font-serif text-gold tabular-nums">{index + 1}.</span>}
                {row.title}
                {withYears && (
                  <span className="ml-2 text-xs text-dim tabular-nums">
                    {row.fromYear}–{row.toYear}-yil
                  </span>
                )}
              </p>
              {row.note && <p className="mt-0.5 line-clamp-2 text-sm text-dim">{row.note}</p>}
            </button>
            {list.length > 1 && (
              <div className="flex flex-col">
                <button
                  type="button"
                  aria-label="Yuqoriga"
                  disabled={index === 0}
                  onClick={() => void move(index, -1)}
                  className="grid h-1/2 min-h-6 w-10 place-items-center text-dim disabled:opacity-30"
                >
                  <ArrowUp className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label="Pastga"
                  disabled={index === list.length - 1}
                  onClick={() => void move(index, 1)}
                  className="grid h-1/2 min-h-6 w-10 place-items-center text-dim disabled:opacity-30"
                >
                  <ArrowDown className="size-4" />
                </button>
              </div>
            )}
          </li>
        ))}
      </ol>
      {!full ? (
        <Button variant="ghost" onClick={startNew}>
          <Plus className="size-4" />
          {itemLabel} qo'shish
        </Button>
      ) : (
        <p className="text-xs text-dim">Eng ko'pi {limit} ta — kam, lekin aniq bo'lsin.</p>
      )}
      <Sheet open={editing !== null} onClose={() => setEditing(null)} title={editing?.id ? itemLabel : `Yangi: ${itemLabel.toLowerCase()}`}>
        {editing && (
          <form
            className="grid gap-3 pb-2"
            onSubmit={(event) => {
              event.preventDefault();
              void save();
            }}
          >
            <Input
              label={titleLabel}
              value={editing.title}
              autoFocus={!editing.id}
              onChange={(event) => setEditing({ ...editing, title: event.target.value })}
            />
            <Textarea
              label={noteLabel}
              value={editing.note}
              onChange={(event) => setEditing({ ...editing, note: event.target.value })}
            />
            {withYears && (
              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="Qaysi yildan (1–15)"
                  type="number"
                  min={1}
                  max={15}
                  value={editing.fromYear ?? 1}
                  onChange={(event) => setEditing({ ...editing, fromYear: clampYear(event.target.value) })}
                />
                <Input
                  label="Qaysi yilgacha"
                  type="number"
                  min={1}
                  max={15}
                  value={editing.toYear ?? 15}
                  onChange={(event) => setEditing({ ...editing, toYear: clampYear(event.target.value) })}
                />
              </div>
            )}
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

function clampYear(value: string): number {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? Math.min(15, Math.max(1, n)) : 1;
}
