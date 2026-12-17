import { useLiveQuery } from "dexie-react-hooks";
import { Eye, EyeOff, Plus } from "lucide-react";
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
import { db, uid } from "@/lib/life/db";
import { formatShort } from "@/lib/life/date";
import type { CollectionItem, CollectionKind } from "@/lib/life/types";
import { useUi } from "@/stores/useUi";
import { COLLECTIONS } from "@/features/collections/config";

export function CollectionPage({ kind }: { kind: CollectionKind }) {
  const config = COLLECTIONS[kind];
  const showToast = useUi((state) => state.showToast);
  const items = useLiveQuery(() => db.items.where("kind").equals(kind).toArray(), [kind], undefined);
  const [filter, setFilter] = useState<string>("all");
  const [editing, setEditing] = useState<CollectionItem | null>(null);
  const [revealed, setRevealed] = useState<Set<string>>(new Set());
  const { confirm, dialog } = useConfirm();

  const list = (items ?? [])
    .filter((item) => filter === "all" || item.status === filter)
    .sort((a, b) => b.createdAt - a.createdAt);
  const doneCount = config.doneStatus ? (items ?? []).filter((item) => item.status === config.doneStatus).length : 0;

  function startNew() {
    const now = Date.now();
    setEditing({
      id: "",
      kind,
      title: "",
      note: "",
      status: config.statuses[0],
      date: null,
      createdAt: now,
      updatedAt: now,
    });
  }

  async function save() {
    if (!editing) return;
    if (!editing.title.trim()) {
      showToast(`${config.titleLabel} kerak`);
      return;
    }
    const row = { ...editing, title: editing.title.trim(), id: editing.id || uid(), updatedAt: Date.now() };
    await db.items.put(row);
    setEditing(null);
    showToast("Saqlandi");
  }

  async function remove() {
    if (!editing?.id) return;
    const ok = await confirm({ title: `${config.itemLabel}ni o'chirish`, body: "Bu yozuv butunlay o'chadi." });
    if (!ok) return;
    await db.items.delete(editing.id);
    setEditing(null);
    showToast("O'chirildi");
  }

  const Icon = config.icon;

  return (
    <div>
      <Header title={config.title} back />
      <div className="grid gap-4 px-4 pb-6">
        <p className="text-sm text-dim">{config.intro}</p>
        {config.doneStatus && (items ?? []).length > 0 && (
          <p className="font-serif text-xl">
            <span className="text-gold tabular-nums">{doneCount}</span>
            <span className="text-dim"> / {(items ?? []).length} · {config.doneStatus.toLowerCase()}</span>
          </p>
        )}
        <Button onClick={startNew}>
          <Plus className="size-4" />
          {config.itemLabel} qo'shish
        </Button>
        {config.statuses.length > 1 && (items ?? []).length > 0 && (
          <div className="flex flex-wrap gap-2">
            <Chip active={filter === "all"} onClick={() => setFilter("all")}>
              Hammasi
            </Chip>
            {config.statuses.map((status) => (
              <Chip key={status} active={filter === status} onClick={() => setFilter(status)}>
                {status}
              </Chip>
            ))}
          </div>
        )}
        {items === undefined && <p className="text-sm text-dim">Ochilmoqda…</p>}
        {items && items.length === 0 && (
          <EmptyState icon={Icon} title={config.emptyTitle} text={config.emptyText} />
        )}
        <ul className="grid gap-2">
          {list.map((item) => {
            const hidden = config.secret && !revealed.has(item.id);
            const done = config.doneStatus === item.status;
            return (
              <li key={item.id} className="rounded-card border border-line bg-surface">
                <div className="flex items-start gap-2 p-3">
                  <button type="button" onClick={() => setEditing(item)} className="min-w-0 flex-1 text-left">
                    <p className={cn("font-medium", done && "text-gold")}>{item.title}</p>
                    {item.note && (
                      <p className={cn("mt-1 line-clamp-3 text-sm whitespace-pre-line text-dim", hidden && "blur-sm select-none")}>
                        {hidden ? "••••••••••••••••••••" : item.note}
                      </p>
                    )}
                    <p className="mt-2 flex flex-wrap gap-x-3 text-xs text-dim">
                      {config.statuses.length > 1 && <span className={cn(done && "text-gold")}>{item.status}</span>}
                      {item.date && <span>{formatShort(item.date)}</span>}
                    </p>
                  </button>
                  {config.secret && (
                    <button
                      type="button"
                      aria-label={hidden ? "Ko'rsatish" : "Yashirish"}
                      onClick={() => {
                        const next = new Set(revealed);
                        if (hidden) next.add(item.id);
                        else next.delete(item.id);
                        setRevealed(next);
                      }}
                      className="grid size-11 shrink-0 place-items-center text-dim"
                    >
                      {hidden ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <Sheet
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.id ? config.itemLabel : `Yangi ${config.itemLabel.toLowerCase()}`}
      >
        {editing && (
          <form
            className="grid gap-3 pb-2"
            onSubmit={(event) => {
              event.preventDefault();
              void save();
            }}
          >
            <Input
              label={config.titleLabel}
              value={editing.title}
              autoFocus={!editing.id}
              onChange={(event) => setEditing({ ...editing, title: event.target.value })}
            />
            <Textarea
              label={config.noteLabel}
              value={editing.note}
              onChange={(event) => setEditing({ ...editing, note: event.target.value })}
            />
            {config.statuses.length > 1 && (
              <Select
                label="Holat"
                value={editing.status}
                onChange={(event) => setEditing({ ...editing, status: event.target.value })}
              >
                {config.statuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </Select>
            )}
            {config.dateLabel && (
              <Input
                type="date"
                label={config.dateLabel}
                value={editing.date ?? ""}
                onChange={(event) => setEditing({ ...editing, date: event.target.value || null })}
              />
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
