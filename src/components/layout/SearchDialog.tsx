import { useNavigate } from "@tanstack/react-router";
import { BookOpen, CheckSquare, NotebookPen } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { db } from "@/lib/life/db";
import type { BookChapter, DayEntry, Task } from "@/lib/life/types";
import { useUi } from "@/stores/useUi";

interface Hit {
  key: string;
  kind: "Vazifa" | "Jurnal" | "Kitob";
  title: string;
  text: string;
  go: () => void;
}

export function SearchDialog() {
  const open = useUi((state) => state.searchOpen);
  const setSearchOpen = useUi((state) => state.setSearchOpen);
  const openTask = useUi((state) => state.openTask);
  const [query, setQuery] = useState("");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [days, setDays] = useState<DayEntry[]>([]);
  const [chapters, setChapters] = useState<BookChapter[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSearchOpen(false);
    };
    window.addEventListener("keydown", onKey);
    void Promise.all([db.tasks.toArray(), db.days.toArray(), db.bookChapters.toArray()]).then(
      ([nextTasks, nextDays, nextChapters]) => {
        setTasks(nextTasks);
        setDays(nextDays);
        setChapters(nextChapters);
      },
    );
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setSearchOpen]);

  const hits = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (needle.length < 1) return [];
    const found: Hit[] = [];
    for (const task of tasks) {
      const blob = `${task.title} ${task.note}`.toLowerCase();
      if (!blob.includes(needle)) continue;
      found.push({
        key: `t-${task.id}`,
        kind: "Vazifa",
        title: task.title,
        text: task.note,
        go: () => {
          void navigate({ to: "/tasks" });
          openTask(task.id);
        },
      });
    }
    for (const day of days) {
      const blob = `${day.journal} ${day.gratitude} ${day.learned} ${day.tomorrowTop}`.toLowerCase();
      if (!blob.includes(needle)) continue;
      found.push({
        key: `d-${day.id}`,
        kind: "Jurnal",
        title: day.id,
        text: day.journal || day.gratitude || day.learned,
        go: () => void navigate({ to: "/journal/$date", params: { date: day.id } }),
      });
    }
    for (const chapter of chapters) {
      const blob = `${chapter.title} ${chapter.blocks
        .map((block) => {
          if (block.type === "text" || block.type === "letter") return block.text;
          if (block.type === "quote") return `${block.text} ${block.by}`;
          if (block.type === "image") return block.caption;
          return "";
        })
        .join(" ")}`.toLowerCase();
      if (!blob.includes(needle)) continue;
      found.push({
        key: `b-${chapter.id}`,
        kind: "Kitob",
        title: `${chapter.year}-bob · ${chapter.title}`,
        text: "Bobga o'tish",
        go: () => void navigate({ to: "/book/$year", params: { year: String(chapter.year) } }),
      });
    }
    return found.slice(0, 20);
  }, [query, tasks, days, chapters, navigate, openTask]);

  return (
    <Modal open={open} onClose={() => setSearchOpen(false)} title="Qidirish">
      <input
        autoFocus
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Vazifa, jurnal, kitob..."
        className="min-h-11 w-full rounded-btn border border-line bg-surface-2 px-3 outline-none focus:border-gold"
      />
      <ul className="mt-3 max-h-80 space-y-2 overflow-y-auto">
        {query.trim() && hits.length === 0 && (
          <li className="py-6 text-center text-sm text-dim">Hech narsa topilmadi</li>
        )}
        {hits.map((hit) => {
          const Icon = hit.kind === "Vazifa" ? CheckSquare : hit.kind === "Jurnal" ? NotebookPen : BookOpen;
          return (
            <li key={hit.key}>
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  setQuery("");
                  hit.go();
                }}
                className="flex w-full min-h-14 items-center gap-3 rounded-btn px-2 text-left hover:bg-surface-2"
              >
                <Icon className="size-4 shrink-0 text-gold" />
                <span className="min-w-0">
                  <span className="block truncate">{hit.title}</span>
                  <span className="block truncate text-xs text-dim">
                    {hit.kind}
                    {hit.text ? ` · ${hit.text}` : ""}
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
