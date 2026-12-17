import { useNavigate } from "@tanstack/react-router";
import { useLiveQuery } from "dexie-react-hooks";
import { NotebookPen } from "lucide-react";
import { useMemo, useState } from "react";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { EmptyState } from "@/components/ui/EmptyState";
import { Stars } from "@/components/ui/Stars";
import { db } from "@/lib/life/db";
import { formatLong, formatMonth, todayISO } from "@/lib/life/date";

export function JournalPage() {
  const days = useLiveQuery(() => db.days.toArray(), [], undefined);
  const [query, setQuery] = useState("");
  const [onlyMemorable, setOnlyMemorable] = useState(false);
  const navigate = useNavigate();
  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = (days ?? [])
      .filter((day) => {
        if (onlyMemorable && !day.memorable) return false;
        if (!needle)
          return (
            hasInk(day.journal, day.gratitude, day.learned, day.tomorrowTop, day.mood, day.events ?? "", day.challenges ?? "") ||
            day.rating > 0 ||
            day.photos.length > 0 ||
            Boolean(day.memorable)
          );
        const blob = `${day.id} ${day.journal} ${day.gratitude} ${day.learned} ${day.tomorrowTop} ${day.mood} ${day.events ?? ""} ${day.challenges ?? ""}`.toLowerCase();
        return blob.includes(needle);
      })
      .sort((a, b) => b.id.localeCompare(a.id));
    const map = new Map<string, typeof list>();
    for (const day of list) {
      const key = day.id.slice(0, 7);
      map.set(key, [...(map.get(key) ?? []), day]);
    }
    return [...map.entries()];
  }, [days, query, onlyMemorable]);

  return (
    <div>
      <Header title="Kundalik" back />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 px-4">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Qidirish: so'z yoki sana (2026-12)"
          aria-label="Kundalikdan qidirish"
          className="min-h-11 rounded-btn border border-line bg-surface px-3 outline-none focus:border-gold"
        />
        <div className="flex gap-2">
          <Chip active={!onlyMemorable} onClick={() => setOnlyMemorable(false)}>
            Barcha kunlar
          </Chip>
          <Chip active={onlyMemorable} onClick={() => setOnlyMemorable(true)}>
            Esda qolarli
          </Chip>
        </div>
        <Button onClick={() => void navigate({ to: "/journal/$date", params: { date: todayISO() } })}>
          Bugungi bet
        </Button>
        {days === undefined && <p className="text-sm text-dim">Ochilmoqda…</p>}
        {days && groups.length === 0 && (
          <EmptyState
            icon={NotebookPen}
            title="Betlar hali bo'sh"
            text="Birinchi kechada uchta savolga javob yoz."
            action={
              <Button onClick={() => void navigate({ to: "/journal/$date", params: { date: todayISO() } })}>
                Yozishni boshlash
              </Button>
            }
          />
        )}
        {groups.map(([month, entries]) => (
          <section key={month}>
            <h2 className="mb-2 font-serif text-2xl capitalize text-gold">{formatMonth(`${month}-01`)}</h2>
            <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">
              {entries.map((day) => (
                <li key={day.id}>
                  <button
                    type="button"
                    onClick={() => void navigate({ to: "/journal/$date", params: { date: day.id } })}
                    className="w-full min-w-0 rounded-card border border-line bg-surface p-4 text-left hover:shadow-gold"
                  >
                    <span className="block capitalize text-text">
                      {formatLong(day.id)}
                      {day.memorable && <span className="ml-2 text-xs normal-case text-gold">esda qolarli</span>}
                    </span>
                    <span className="mt-1 block truncate text-sm text-dim">
                      {day.journal || day.events || day.gratitude || day.learned || (day.photos.length ? `${day.photos.length} ta rasm` : "Baholangan kun")}
                    </span>
                    {day.rating > 0 && <Stars value={day.rating} />}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

function hasInk(...parts: string[]) {
  return parts.some((part) => part.trim().length > 0);
}
