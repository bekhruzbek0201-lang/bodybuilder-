import { Link } from "@tanstack/react-router";
import { BookOpen, CalendarHeart, GitBranch, Hourglass, Shuffle, Sparkles, Target, Trophy } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Header } from "@/components/layout/Header";
import { Chip } from "@/components/ui/Chip";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatLong } from "@/lib/life/date";
import { loadLessons, loadTimeline, type Lesson, type TimelineItem, type TimelineKind } from "@/lib/life/timeline";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/life/db";

const KIND: Record<TimelineKind, { label: string; icon: typeof Trophy }> = {
  day: { label: "Kunlar", icon: CalendarHeart },
  achievement: { label: "Yutuqlar", icon: Trophy },
  goal: { label: "Maqsadlar", icon: Target },
  decision: { label: "Qarorlar", icon: GitBranch },
  event: { label: "Voqealar", icon: Sparkles },
  capsule: { label: "Kapsulalar", icon: Hourglass },
};

export function TimelinePage({ view }: { view: "timeline" | "lessons" }) {
  // Re-load whenever any source table changes.
  const version = useLiveQuery(
    async () =>
      [await db.days.count(), await db.items.count(), await db.goals.count(), await db.decisions.count(), await db.events.count(), await db.periods.count()].join(":"),
    [],
    "",
  );
  const [items, setItems] = useState<TimelineItem[] | null>(null);
  const [lessons, setLessons] = useState<Lesson[] | null>(null);
  const [filter, setFilter] = useState<TimelineKind | "all">("all");
  const [pick, setPick] = useState<Lesson | null>(null);

  useEffect(() => {
    let alive = true;
    void Promise.all([loadTimeline(), loadLessons()]).then(([nextItems, nextLessons]) => {
      if (!alive) return;
      setItems(nextItems);
      setLessons(nextLessons);
    });
    return () => {
      alive = false;
    };
  }, [version]);

  const years = useMemo(() => {
    const list = (items ?? []).filter((item) => filter === "all" || item.kind === filter);
    const map = new Map<string, TimelineItem[]>();
    for (const item of list) map.set(item.date.slice(0, 4), [...(map.get(item.date.slice(0, 4)) ?? []), item]);
    return [...map.entries()];
  }, [items, filter]);

  return (
    <div>
      <Header title={view === "lessons" ? "Hayot saboqlari" : "Hayot chizig'i"} back />
      <div className="grid gap-4 px-4 pb-8">
        <div className="flex gap-2">
          <Link to="/timeline" search={{ view: undefined }} className={tab(view === "timeline")}>
            Vaqt chizig'i
          </Link>
          <Link to="/timeline" search={{ view: "lessons" }} className={tab(view === "lessons")}>
            Saboqlar
          </Link>
          <Link to="/memories" className={tab(false)}>
            Kunlar
          </Link>
        </div>

        {view === "timeline" && (
          <>
            <p className="text-sm text-dim">
              Faqat o'zing yozgan narsalardan tuziladi: esda qolarli va rasmli kunlar, yutuqlar, bajarilgan maqsadlar, qarorlar, muhim voqealar.
            </p>
            <div className="flex flex-wrap gap-2">
              <Chip active={filter === "all"} onClick={() => setFilter("all")}>
                Hammasi
              </Chip>
              {(Object.keys(KIND) as TimelineKind[]).map((kind) => (
                <Chip key={kind} active={filter === kind} onClick={() => setFilter(kind)}>
                  {KIND[kind].label}
                </Chip>
              ))}
            </div>
            {items === null && <p className="text-sm text-dim">Ochilmoqda…</p>}
            {items && years.length === 0 && (
              <EmptyState
                icon={Sparkles}
                title="Vaqt chizig'i hali bo'sh"
                text="Kundalikda kunni 'esda qolarli' deb belgila yoki yutuq qo'sh — ular shu yerda paydo bo'ladi."
              />
            )}
            {years.map(([year, list]) => (
              <section key={year} className="grid gap-2">
                <h2 className="font-serif text-3xl text-gold">{year}</h2>
                <ol className="relative grid gap-3 border-l border-line pl-4">
                  {list.map((item) => {
                    const Icon = KIND[item.kind].icon;
                    return (
                      <li key={item.id} className="relative">
                        <span className="absolute top-3 -left-[23px] grid size-3.5 place-items-center rounded-full border border-gold bg-surface" />
                        <Link
                          to={item.to}
                          params={item.params}
                          className="flex gap-3 rounded-card border border-line bg-surface p-3 transition hover:border-gold/40"
                        >
                          {item.photo && <img src={item.photo} alt="" className="size-14 shrink-0 rounded-btn object-cover" />}
                          <div className="min-w-0 flex-1">
                            <p className="flex items-center gap-1.5 text-xs text-dim">
                              <Icon className="size-3.5 text-gold" />
                              <span className="capitalize">{formatLong(item.date)}</span>
                            </p>
                            <p className="mt-0.5 font-medium">{item.title}</p>
                            {item.text && <p className="mt-0.5 line-clamp-2 text-sm text-dim">{item.text}</p>}
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              </section>
            ))}
          </>
        )}

        {view === "lessons" && (
          <>
            <p className="text-sm text-dim">Kundalik, maqsadlar, qarorlar va davr xulosalarida yozgan barcha saboqlaring bir joyda.</p>
            {lessons && lessons.length > 1 && (
              <button
                type="button"
                onClick={() => setPick(lessons[Math.floor(Math.random() * lessons.length)])}
                className="flex min-h-12 items-center justify-center gap-2 rounded-btn border border-gold/50 text-sm text-gold"
              >
                <Shuffle className="size-4" />
                Tasodifiy saboq
              </button>
            )}
            {pick && (
              <blockquote className="rounded-card border border-gold/40 bg-surface p-4">
                <p className="font-serif text-xl leading-relaxed whitespace-pre-line">{pick.text}</p>
                <p className="mt-2 text-xs text-dim">
                  {pick.source} · {pick.date}
                </p>
              </blockquote>
            )}
            {lessons === null && <p className="text-sm text-dim">Ochilmoqda…</p>}
            {lessons && lessons.length === 0 && (
              <EmptyState icon={BookOpen} title="Saboqlar hali yo'q" text="Kundalikdagi 'O'rgangan narsam' va 'Qiyinchilik va saboq' maydonlari shu yerga yig'iladi." />
            )}
            <ul className="grid gap-2">
              {(lessons ?? []).map((lesson) => (
                <li key={lesson.id}>
                  <Link to={lesson.to} params={lesson.params} className="block rounded-card border border-line bg-surface p-3">
                    <p className="text-xs text-dim">
                      {lesson.source} · {lesson.date}
                    </p>
                    <p className="mt-1 line-clamp-4 text-sm whitespace-pre-line">{lesson.text}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}

function tab(active: boolean) {
  return `min-h-10 rounded-full px-4 py-2 text-sm ${active ? "bg-gold text-ink" : "border border-line text-dim"}`;
}
