import { useNavigate } from "@tanstack/react-router";
import { BookOpen, Brain, CalendarDays, CheckSquare, Compass, NotebookPen, Scale, Target, type LucideIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { COLLECTIONS } from "@/features/collections/config";
import { db } from "@/lib/life/db";
import { formatLong } from "@/lib/life/date";
import { useGoals } from "@/stores/useGoals";
import { useUi } from "@/stores/useUi";

interface Doc {
  key: string;
  kind: string;
  icon: LucideIcon;
  title: string;
  body: string;
  go: () => void;
}

const norm = (value: string) => value.toLowerCase().replace(/[‘’ʻʼ`]/g, "'");

function snippet(body: string, needle: string): string {
  const flat = body.replace(/\s+/g, " ").trim();
  const at = norm(flat).indexOf(needle);
  if (at < 0) return flat.slice(0, 90);
  const start = Math.max(0, at - 30);
  return `${start > 0 ? "…" : ""}${flat.slice(start, at + needle.length + 60)}`;
}

/** Global search across every local record type. Runs entirely on-device. */
export function SearchDialog() {
  const open = useUi((state) => state.searchOpen);
  const setSearchOpen = useUi((state) => state.setSearchOpen);
  const openTask = useUi((state) => state.openTask);
  const openGoal = useGoals((state) => state.openEditor);
  const [query, setQuery] = useState("");
  const [docs, setDocs] = useState<Doc[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSearchOpen(false);
    };
    window.addEventListener("keydown", onKey);
    void (async () => {
      const [tasks, days, chapters, goals, decisions, events, notes, items, areas, compass] = await Promise.all([
        db.tasks.toArray(),
        db.days.toArray(),
        db.bookChapters.toArray(),
        db.goals.toArray(),
        db.decisions.toArray(),
        db.events.toArray(),
        db.notes.toArray(),
        db.items.toArray(),
        db.areas.toArray(),
        db.compass.toArray(),
      ]);
      const out: Doc[] = [];
      for (const task of tasks)
        out.push({ key: `t-${task.id}`, kind: "Vazifa", icon: CheckSquare, title: task.title, body: task.note, go: () => openTask(task.id) });
      for (const day of days)
        out.push({
          key: `d-${day.id}`,
          kind: "Kundalik",
          icon: NotebookPen,
          title: formatLong(day.id),
          body: [day.journal, day.gratitude, day.learned, day.events, day.challenges, day.tomorrowTop, day.mood, day.id].filter(Boolean).join(" · "),
          go: () => void navigate({ to: "/journal/$date", params: { date: day.id } }),
        });
      for (const chapter of chapters)
        out.push({
          key: `b-${chapter.id}`,
          kind: "Kitob",
          icon: BookOpen,
          title: `${chapter.year}-bob · ${chapter.title}`,
          body: chapter.blocks
            .map((block) => {
              if (block.type === "text" || block.type === "letter") return block.text;
              if (block.type === "quote") return `${block.text} ${block.by}`;
              if (block.type === "image") return block.caption;
              return "";
            })
            .join(" "),
          go: () => void navigate({ to: "/book/$year", params: { year: String(chapter.year) } }),
        });
      for (const goal of goals)
        out.push({
          key: `g-${goal.id}`,
          kind: "Maqsad",
          icon: Target,
          title: goal.title,
          body: [goal.description, goal.why, goal.expected, goal.obstacles, goal.lessons].filter(Boolean).join(" · "),
          go: () => openGoal(goal.id),
        });
      for (const decision of decisions)
        out.push({
          key: `q-${decision.id}`,
          kind: "Qaror",
          icon: Scale,
          title: decision.title,
          body: [decision.reason, decision.options, decision.expected, decision.outcome, decision.lesson].filter(Boolean).join(" · "),
          go: () => void navigate({ to: "/decisions" }),
        });
      for (const event of events)
        out.push({ key: `e-${event.id}`, kind: "Taqvim", icon: CalendarDays, title: event.title, body: [event.note, event.date].filter(Boolean).join(" · "), go: () => void navigate({ to: "/calendar" }) });
      for (const note of notes)
        out.push({ key: `n-${note.id}`, kind: "Bilim", icon: Brain, title: note.title, body: [note.body, note.source, note.tags.join(" ")].join(" "), go: () => void navigate({ to: "/knowledge" }) });
      for (const item of items) {
        const config = COLLECTIONS[item.kind];
        if (!config) continue;
        out.push({
          key: `i-${item.id}`,
          kind: config.title,
          icon: config.icon,
          title: item.title,
          // Vault notes stay out of the index; only titles are searchable.
          body: config.secret ? "" : [item.note, (item.tags ?? []).join(" ")].join(" "),
          go: () => void navigate({ to: `/${item.kind}` }),
        });
      }
      for (const area of areas)
        out.push({ key: `a-${area.id}`, kind: "Hayot sohasi", icon: Compass, title: area.name, body: [area.current, area.desired, area.goal, area.nextStep].join(" · "), go: () => void navigate({ to: "/compass" }) });
      for (const entry of compass)
        out.push({ key: `c-${entry.id}`, kind: "Kompas", icon: Compass, title: entry.title || "Kompas", body: entry.note, go: () => void navigate({ to: "/compass" }) });
      setDocs(out);
    })();
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setSearchOpen, navigate, openTask, openGoal]);

  const hits = useMemo(() => {
    const needle = norm(query.trim());
    if (!needle) return [];
    const words = needle.split(/\s+/);
    const scored: { doc: Doc; score: number; text: string }[] = [];
    for (const doc of docs) {
      const title = norm(doc.title);
      const body = norm(doc.body ?? "");
      if (!words.every((word) => title.includes(word) || body.includes(word))) continue;
      const score = (title.includes(needle) ? 10 : 0) + (title.startsWith(needle) ? 5 : 0) + words.filter((word) => title.includes(word)).length;
      scored.push({ doc, score, text: body.includes(words[0]) ? snippet(doc.body, words[0]) : "" });
    }
    return scored.sort((a, b) => b.score - a.score).slice(0, 40);
  }, [query, docs]);

  return (
    <Modal open={open} onClose={() => setSearchOpen(false)} title="Qidirish">
      <input
        autoFocus
        type="search"
        aria-label="Qidiruv so'zi"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Kundalik, maqsad, qaror, xotira..."
        className="min-h-11 w-full rounded-btn border border-line bg-surface-2 px-3 outline-none focus:border-gold"
      />
      <p className="mt-2 text-xs text-dim" aria-live="polite">
        {query.trim() ? `${hits.length} ta natija` : `${docs.length} ta yozuv ichidan qidiriladi. Hammasi shu qurilmada.`}
      </p>
      <ul className="mt-2 max-h-[60dvh] space-y-1 overflow-y-auto">
        {query.trim() && hits.length === 0 && <li className="py-6 text-center text-sm text-dim">Hech narsa topilmadi</li>}
        {hits.map(({ doc, text }) => {
          const Icon = doc.icon;
          return (
            <li key={doc.key}>
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  setQuery("");
                  doc.go();
                }}
                className="flex min-h-14 w-full items-center gap-3 rounded-btn px-2 text-left hover:bg-surface-2"
              >
                <Icon className="size-4 shrink-0 text-gold" aria-hidden />
                <span className="min-w-0">
                  <span className="block truncate">{doc.title}</span>
                  <span className="block truncate text-xs text-dim">
                    {doc.kind}
                    {text ? ` · ${text}` : ""}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}
