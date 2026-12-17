import { Link } from "@tanstack/react-router";
import { useLiveQuery } from "dexie-react-hooks";
import { BookMarked, GraduationCap, Lightbulb, Library, Plus, Search, Wrench } from "lucide-react";
import { useMemo, useState } from "react";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Select } from "@/components/ui/Input";
import { Sheet } from "@/components/ui/Sheet";
import { Textarea } from "@/components/ui/Textarea";
import { db, uid } from "@/lib/life/db";
import type { KnowledgeNote, NoteKind } from "@/lib/life/types";
import { useUi } from "@/stores/useUi";

export const NOTE_KIND_LABEL: Record<NoteKind, string> = {
  note: "Eslatma",
  summary: "Kitob xulosasi",
  quote: "Iqtibos",
  idea: "Fikr",
  subject: "Fan / mavzu",
  doc: "Muhim hujjat",
};

function blankNote(kind: NoteKind = "note"): KnowledgeNote {
  const now = Date.now();
  return { id: "", kind, title: "", body: "", tags: [], source: "", createdAt: now, updatedAt: now };
}

export function KnowledgePage() {
  const notes = useLiveQuery(() => db.notes.toArray(), [], undefined);
  const books = useLiveQuery(() => db.items.where("kind").equals("books").count(), [], 0);
  const ideas = useLiveQuery(() => db.items.where("kind").equals("ideas").count(), [], 0);
  const skills = useLiveQuery(() => db.items.where("kind").equals("skills").count(), [], 0);
  const showToast = useUi((state) => state.showToast);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<NoteKind | "all">("all");
  const [tag, setTag] = useState<string | null>(null);
  const [editing, setEditing] = useState<KnowledgeNote | null>(null);
  const [tagText, setTagText] = useState("");
  const { confirm, dialog } = useConfirm();

  const allTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const note of notes ?? []) for (const item of note.tags) counts.set(item, (counts.get(item) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 20);
  }, [notes]);

  const list = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return (notes ?? [])
      .filter((note) => kind === "all" || note.kind === kind)
      .filter((note) => !tag || note.tags.includes(tag))
      .filter((note) => !needle || `${note.title} ${note.body} ${note.source} ${note.tags.join(" ")}`.toLowerCase().includes(needle))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [notes, query, kind, tag]);

  function open(note: KnowledgeNote) {
    setEditing(note);
    setTagText(note.tags.join(", "));
  }

  async function save() {
    if (!editing) return;
    if (!editing.title.trim() && !editing.body.trim()) {
      showToast("Sarlavha yoki matn kerak");
      return;
    }
    const tags = [...new Set(tagText.split(",").map((item) => item.trim().toLowerCase().replace(/^#/, "")).filter(Boolean))];
    await db.notes.put({
      ...editing,
      id: editing.id || uid(),
      title: editing.title.trim() || editing.body.trim().slice(0, 60),
      tags,
      updatedAt: Date.now(),
    });
    setEditing(null);
    showToast("Saqlandi");
  }

  async function remove() {
    if (!editing?.id) return;
    if (!(await confirm({ title: "Yozuvni o'chirish", body: "Bu bilim yozuvi butunlay o'chadi." }))) return;
    await db.notes.delete(editing.id);
    setEditing(null);
    showToast("O'chirildi");
  }

  return (
    <div>
      <Header title="Bilim markazi" back />
      <div className="grid gap-4 px-4 pb-8">
        <p className="text-sm text-dim">Shaxsiy kutubxona: xulosalar, iqtiboslar, fikrlar, fanlar va muhim hujjatlar — teglar bilan.</p>
        <div className="grid grid-cols-4 gap-2 text-center text-xs">
          <Shortcut to="/books" icon={BookMarked} label="Kitoblar" count={books ?? 0} />
          <Shortcut to="/ideas" icon={Lightbulb} label="G'oyalar" count={ideas ?? 0} />
          <Shortcut to="/education" icon={GraduationCap} label="Ta'lim" />
          <Shortcut to="/skills" icon={Wrench} label="Ko'nikma" count={skills ?? 0} />
        </div>
        <Button onClick={() => open(blankNote(kind === "all" ? "note" : kind))}>
          <Plus className="size-4" />
          Bilim qo'shish
        </Button>
        <label className="flex min-h-11 items-center gap-2 rounded-btn border border-line bg-surface px-3">
          <Search className="size-4 text-dim" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Bilim bazasidan qidirish"
            aria-label="Bilim bazasidan qidirish"
            className="min-w-0 flex-1 bg-transparent outline-none"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <Chip active={kind === "all"} onClick={() => setKind("all")}>
            Hammasi
          </Chip>
          {(Object.keys(NOTE_KIND_LABEL) as NoteKind[]).map((item) => (
            <Chip key={item} active={kind === item} onClick={() => setKind(item)}>
              {NOTE_KIND_LABEL[item]}
            </Chip>
          ))}
        </div>
        {allTags.length > 0 && (
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
            {allTags.map(([item, count]) => (
              <button
                key={item}
                type="button"
                onClick={() => setTag(tag === item ? null : item)}
                className={tag === item ? "min-h-8 text-gold underline" : "min-h-8 text-dim"}
              >
                #{item} <span className="text-xs">{count}</span>
              </button>
            ))}
          </div>
        )}
        {notes === undefined && <p className="text-sm text-dim">Ochilmoqda…</p>}
        {notes && notes.length === 0 && (
          <EmptyState icon={Library} title="Bilim bazasi bo'sh" text="O'qigan kitobingdan bitta asosiy fikr yoki iqtibos bilan boshla." />
        )}
        {notes && notes.length > 0 && list.length === 0 && <p className="text-sm text-dim">Hech narsa topilmadi.</p>}
        <ul className="grid gap-2">
          {list.map((note) => (
            <li key={note.id}>
              <button type="button" onClick={() => open(note)} className="w-full rounded-card border border-line bg-surface p-3 text-left">
                <p className="text-xs text-gold">{NOTE_KIND_LABEL[note.kind]}</p>
                <p className={note.kind === "quote" ? "font-serif text-lg" : "font-medium"}>{note.title}</p>
                {note.body && note.body !== note.title && <p className="mt-1 line-clamp-3 text-sm whitespace-pre-line text-dim">{note.body}</p>}
                <p className="mt-2 flex flex-wrap gap-x-3 text-xs text-dim">
                  {note.source && <span>{note.source}</span>}
                  {note.tags.map((item) => (
                    <span key={item}>#{item}</span>
                  ))}
                </p>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <Sheet open={editing !== null} onClose={() => setEditing(null)} title={editing?.id ? "Bilim yozuvi" : "Yangi bilim"}>
        {editing && (
          <form
            className="grid gap-3 pb-2"
            onSubmit={(event) => {
              event.preventDefault();
              void save();
            }}
          >
            <Select label="Turi" value={editing.kind} onChange={(event) => setEditing({ ...editing, kind: event.target.value as NoteKind })}>
              {(Object.keys(NOTE_KIND_LABEL) as NoteKind[]).map((item) => (
                <option key={item} value={item}>
                  {NOTE_KIND_LABEL[item]}
                </option>
              ))}
            </Select>
            <Input label="Sarlavha" value={editing.title} autoFocus={!editing.id} onChange={(event) => setEditing({ ...editing, title: event.target.value })} />
            <Textarea label="Matn" className="min-h-40" value={editing.body} onChange={(event) => setEditing({ ...editing, body: event.target.value })} />
            <Input
              label="Manba (kitob, muallif, havola)"
              value={editing.source}
              onChange={(event) => setEditing({ ...editing, source: event.target.value })}
            />
            <Input label="Teglar (vergul bilan)" value={tagText} onChange={(event) => setTagText(event.target.value)} />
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

function Shortcut({ to, icon: Icon, label, count }: { to: string; icon: typeof Library; label: string; count?: number }) {
  return (
    <Link to={to} className="grid min-h-16 place-items-center gap-1 rounded-btn border border-line bg-surface p-2">
      <Icon className="size-4 text-gold" />
      <span>{label}</span>
      {count !== undefined && <span className="text-dim tabular-nums">{count}</span>}
    </Link>
  );
}
