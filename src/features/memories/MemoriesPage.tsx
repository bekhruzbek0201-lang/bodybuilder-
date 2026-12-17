import { Link, useNavigate } from "@tanstack/react-router";
import { useLiveQuery } from "dexie-react-hooks";
import { Camera, Shuffle, Sparkles, Star } from "lucide-react";
import { useMemo, useState } from "react";
import { Header } from "@/components/layout/Header";
import { Chip } from "@/components/ui/Chip";
import { EmptyState } from "@/components/ui/EmptyState";
import { db } from "@/lib/life/db";
import { formatLong, formatMonth, todayISO } from "@/lib/life/date";
import { lookbacks, onThisDay, snippet, type MemoryHit } from "@/lib/life/memories";
import { isDayWritten } from "@/lib/life/periodStats";
import type { DayEntry } from "@/lib/life/types";

type Filter = "all" | "best" | "photos" | "memorable";
const PAGE = 30;

export function MemoriesPage() {
  const navigate = useNavigate();
  const today = todayISO();
  const all = useLiveQuery(() => db.days.toArray(), [], undefined);
  const [filter, setFilter] = useState<Filter>("all");
  const [limit, setLimit] = useState(PAGE);

  const written = useMemo(
    () => (all ?? []).filter(isDayWritten).sort((a, b) => b.id.localeCompare(a.id)),
    [all],
  );
  const highlights: MemoryHit[] = useMemo(
    () => [...onThisDay(written, today), ...lookbacks(written, today)],
    [written, today],
  );
  const filtered = written.filter((entry) =>
    filter === "memorable" ? Boolean(entry.memorable) : filter === "best" ? entry.rating >= 4 : filter === "photos" ? entry.photos.length > 0 : true,
  );
  const photoCount = written.reduce((sum, entry) => sum + entry.photos.length, 0);

  const groups: { month: string; items: DayEntry[] }[] = [];
  for (const entry of filtered.slice(0, limit)) {
    const month = entry.id.slice(0, 7);
    const last = groups[groups.length - 1];
    if (last && last.month === month) last.items.push(entry);
    else groups.push({ month, items: [entry] });
  }

  function randomMemory() {
    const pool = written.filter((entry) => entry.id !== today);
    if (!pool.length) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    void navigate({ to: "/journal/$date", params: { date: pick.id } });
  }

  return (
    <div>
      <Header title="Xotiralar" />
      <div className="grid gap-5 px-4 pb-6">
        <section className="grid grid-cols-3 gap-2">
          <Stat label="Yozilgan kun" value={written.length} />
          <Stat label="Rasm" value={photoCount} />
          <Stat label="Yaxshi kun" value={written.filter((entry) => entry.rating >= 4).length} />
        </section>

        <div className="grid grid-cols-2 gap-2">
          <Link to="/timeline" className="flex min-h-12 items-center justify-center rounded-btn border border-line bg-surface text-sm">
            Hayot chizig'i
          </Link>
          <Link to="/timeline" search={{ view: "lessons" }} className="flex min-h-12 items-center justify-center rounded-btn border border-line bg-surface text-sm">
            Saboqlar
          </Link>
        </div>

        {all === undefined ? (
          <p className="text-sm text-dim">Ochilmoqda…</p>
        ) : written.length === 0 ? (
          <EmptyState
            icon={Sparkles}
            title="Xotiralar shu yerda yig'iladi"
            text="Har kecha kunni yopib, bir-ikki jumla yoz. Bir yildan keyin bugungi kun shu yerda seni kutib turadi."
            action={
              <Link
                to="/journal/$date"
                params={{ date: today }}
                className="inline-flex min-h-11 items-center rounded-btn bg-gold px-4 text-sm font-medium text-ink"
              >
                Bugungi betni yozish
              </Link>
            }
          />
        ) : (
          <>
            {highlights.length > 0 && (
              <section className="grid gap-2">
                <h2 className="font-serif text-2xl">Bugun eslash uchun</h2>
                {highlights.map((hit) => (
                  <MemoryCard key={`${hit.label}-${hit.entry.id}`} hit={hit} />
                ))}
              </section>
            )}

            <button
              type="button"
              onClick={randomMemory}
              className="flex min-h-12 items-center justify-center gap-2 rounded-btn border border-gold/50 text-sm text-gold transition duration-200 hover:shadow-gold"
            >
              <Shuffle className="size-4" />
              Tasodifiy kunni eslash
            </button>

            <section className="grid gap-3">
              <div className="flex flex-wrap gap-2">
                <Chip active={filter === "all"} onClick={() => setFilter("all")}>
                  Hammasi
                </Chip>
                <Chip active={filter === "memorable"} onClick={() => setFilter("memorable")}>
                  Esda qolarli
                </Chip>
                <Chip active={filter === "best"} onClick={() => setFilter("best")}>
                  Eng yaxshi kunlar
                </Chip>
                <Chip active={filter === "photos"} onClick={() => setFilter("photos")}>
                  Rasmli
                </Chip>
              </div>
              {groups.length === 0 && <p className="text-sm text-dim">Bu filtrda kun yo'q.</p>}
              {groups.map((group) => (
                <div key={group.month} className="grid gap-2">
                  <h3 className="mt-2 text-xs tracking-widest text-gold uppercase">
                    {formatMonth(`${group.month}-01`)}
                  </h3>
                  {group.items.map((entry) => (
                    <DayRow key={entry.id} entry={entry} />
                  ))}
                </div>
              ))}
              {filtered.length > limit && (
                <button
                  type="button"
                  onClick={() => setLimit(limit + PAGE)}
                  className="min-h-11 rounded-btn border border-line text-sm text-dim"
                >
                  Yana ko'rsatish
                </button>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-btn border border-line bg-surface px-3 py-2.5">
      <p className="font-serif text-2xl text-gold tabular-nums">{value}</p>
      <p className="text-xs text-dim">{label}</p>
    </div>
  );
}

export function MemoryCard({ hit }: { hit: MemoryHit }) {
  const { entry } = hit;
  return (
    <Link
      to="/journal/$date"
      params={{ date: entry.id }}
      className="flex gap-3 rounded-card border border-gold/40 bg-surface p-3 transition duration-200 hover:shadow-gold"
    >
      {entry.photos[0] && (
        <img src={entry.photos[0]} alt="" className="size-16 shrink-0 rounded-btn object-cover" />
      )}
      <div className="min-w-0 flex-1">
        <p className="text-xs tracking-widest text-gold uppercase">{hit.label}</p>
        <p className="text-xs text-dim capitalize">{formatLong(entry.id)}</p>
        <p className="mt-1 line-clamp-2 text-sm">{snippet(entry)}</p>
      </div>
    </Link>
  );
}

function DayRow({ entry }: { entry: DayEntry }) {
  return (
    <Link
      to="/journal/$date"
      params={{ date: entry.id }}
      className="flex items-start gap-3 rounded-btn border border-line bg-surface p-3 transition duration-200 hover:border-gold/40"
    >
      <div className="w-10 shrink-0 text-center">
        <p className="font-serif text-2xl leading-none text-gold tabular-nums">{Number(entry.id.slice(8))}</p>
        {entry.rating > 0 && (
          <p className="mt-1 flex items-center justify-center gap-0.5 text-[11px] text-dim">
            {entry.rating}
            <Star className="size-3 fill-gold text-gold" />
          </p>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-dim capitalize">
          {formatLong(entry.id).split(",")[1]?.trim()}
          {entry.mood && ` · ${entry.mood}`}
        </p>
        <p className="line-clamp-2 text-sm">{snippet(entry, 110)}</p>
      </div>
      {entry.photos.length > 0 && (
        <span className="flex shrink-0 items-center gap-1 text-xs text-dim">
          <Camera className="size-3.5" />
          {entry.photos.length}
        </span>
      )}
    </Link>
  );
}
