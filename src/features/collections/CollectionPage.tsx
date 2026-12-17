import { useLiveQuery } from "dexie-react-hooks";
import { differenceInCalendarDays, parseISO } from "date-fns";
import { Eye, EyeOff, Plus, Search } from "lucide-react";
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
import { formatShort, todayISO } from "@/lib/life/date";
import { ProgressBar } from "@/components/ui/ProgressBar";
import type { CollectionItem, CollectionKind } from "@/lib/life/types";
import { useUi } from "@/stores/useUi";
import { COLLECTIONS } from "@/features/collections/config";

export function CollectionPage({ kind }: { kind: CollectionKind }) {
  const config = COLLECTIONS[kind];
  const showToast = useUi((state) => state.showToast);
  const items = useLiveQuery(() => db.items.where("kind").equals(kind).toArray(), [kind], undefined);
  const [filter, setFilter] = useState<string>("all");
  const [editing, setEditing] = useState<CollectionItem | null>(null);
  const [query, setQuery] = useState("");
  const openTask = useUi((state) => state.openTask);
  const projectTasks = useLiveQuery(
    () => (kind === "projects" ? db.tasks.filter((task) => Boolean(task.projectId)).toArray() : []),
    [kind],
    [],
  );
  const fields = config.fields ?? [];
  const [revealed, setRevealed] = useState<Set<string>>(new Set());
  const { confirm, dialog } = useConfirm();

  const list = (items ?? [])
    .filter((item) => filter === "all" || item.status === filter)
    .filter((item) => {
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return [item.title, config.secret ? "" : item.note, ...(item.tags ?? [])].join(" ").toLowerCase().includes(q);
    })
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
    if (row.tags) row.tags = [...new Set(row.tags.map((tag) => tag.trim().toLowerCase()).filter(Boolean))];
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
        {(items ?? []).length > 5 && (
          <label className="flex min-h-11 items-center gap-2 rounded-btn border border-line bg-surface px-3">
            <Search className="size-4 text-dim" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Qidirish"
              aria-label="Qidirish"
              className="min-w-0 flex-1 bg-transparent outline-none"
            />
          </label>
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
                      {(item.tags ?? []).map((tag) => (
                        <span key={tag}>#{tag}</span>
                      ))}
                      {fields.includes("tasks") && (() => {
                        const linked = (projectTasks ?? []).filter((task) => task.projectId === item.id);
                        return linked.length ? <span>{linked.filter((task) => task.done).length}/{linked.length} vazifa</span> : null;
                      })()}
                      {fields.includes("contact") && <ContactBadge item={item} />}
                    </p>
                    {fields.includes("money") && item.target ? (
                      <div className="mt-2">
                        <ProgressBar value={Math.min(100, ((item.amount ?? 0) / item.target) * 100)} />
                        <p className="mt-1 text-xs text-dim tabular-nums">
                          {money(item.amount ?? 0)} / {money(item.target)}
                        </p>
                      </div>
                    ) : null}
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
            {fields.includes("money") && (
              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="Yig'ildi"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={editing.amount ?? ""}
                  onChange={(event) => setEditing({ ...editing, amount: event.target.value === "" ? null : Number(event.target.value) })}
                />
                <Input
                  label="Maqsad summa"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={editing.target ?? ""}
                  onChange={(event) => setEditing({ ...editing, target: event.target.value === "" ? null : Number(event.target.value) })}
                />
              </div>
            )}
            {fields.includes("contact") && (
              <div className="grid grid-cols-2 gap-2">
                <Select
                  label="Aloqada bo'lish"
                  value={String(editing.every ?? "")}
                  onChange={(event) => setEditing({ ...editing, every: event.target.value ? Number(event.target.value) : null })}
                >
                  <option value="">Eslatmasiz</option>
                  <option value="7">Har hafta</option>
                  <option value="14">2 haftada</option>
                  <option value="30">Har oy</option>
                  <option value="90">3 oyda</option>
                </Select>
                <Input
                  label="Oxirgi aloqa"
                  type="date"
                  value={editing.lastContact ?? ""}
                  onChange={(event) => setEditing({ ...editing, lastContact: event.target.value || null })}
                />
                <Button variant="ghost" onClick={() => setEditing({ ...editing, lastContact: todayISO() })}>
                  Bugun bog'landim
                </Button>
              </div>
            )}
            {fields.includes("tags") && (
              <Input
                label="Teglar (vergul bilan)"
                value={(editing.tags ?? []).join(", ")}
                onChange={(event) => setEditing({ ...editing, tags: event.target.value.split(",") })}
              />
            )}
            {fields.includes("tasks") && editing.id && (
              <div className="grid gap-1 rounded-card border border-line p-3">
                <p className="text-sm text-dim">Loyiha vazifalari</p>
                {(projectTasks ?? [])
                  .filter((task) => task.projectId === editing.id)
                  .map((task) => (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => openTask(task.id)}
                      className={cn("min-h-10 truncate text-left text-sm", task.done && "text-dim line-through")}
                    >
                      {task.title}
                    </button>
                  ))}
                <Button variant="ghost" onClick={() => openTask(undefined, { projectId: editing.id })}>
                  <Plus className="size-4" />
                  Vazifa qo'shish
                </Button>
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

function money(value: number): string {
  return new Intl.NumberFormat("uz-UZ").format(value);
}

function ContactBadge({ item }: { item: CollectionItem }) {
  if (!item.every) return null;
  if (!item.lastContact) return <span className="text-gold">aloqa sanasi yo'q</span>;
  const since = differenceInCalendarDays(new Date(), parseISO(item.lastContact));
  if (since >= item.every) return <span className="text-gold">bog'lanish vaqti keldi · {since} kun</span>;
  return <span>{since} kun oldin gaplashilgan</span>;
}
