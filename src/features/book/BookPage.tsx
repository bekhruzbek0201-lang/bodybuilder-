import { useNavigate } from "@tanstack/react-router";
import { useLiveQuery } from "dexie-react-hooks";
import { Header } from "@/components/layout/Header";
import { CHAPTERS } from "@/lib/life/constants";
import { db } from "@/lib/life/db";
import { formatStamp, yearIndex } from "@/lib/life/date";
import { cn } from "@/lib/cn";
import { useSettings } from "@/stores/useSettings";

export function BookPage() {
  const chapters = useLiveQuery(() => db.bookChapters.orderBy("year").toArray(), [], undefined);
  const dayOne = useSettings((state) => state.dayOneDate);
  const navigate = useNavigate();
  const current = yearIndex(dayOne) + 1;

  return (
    <div>
      <Header title="Kitob" />
      <div className="grid gap-3 px-4">
        <p className="text-sm text-dim">O'n besh bob. Har yil — alohida muqova.</p>
        {chapters === undefined && <p className="text-sm text-dim">Ochilmoqda…</p>}
        {chapters?.map((chapter) => {
          const meta = CHAPTERS.find((item) => item.year === chapter.year);
          return (
            <button
              key={chapter.id}
              type="button"
              onClick={() => void navigate({ to: "/book/$year", params: { year: String(chapter.year) } })}
              className={cn(
                "rounded-card border bg-surface p-4 text-left transition duration-200 hover:shadow-gold",
                chapter.year === current ? "border-gold" : "border-line",
              )}
            >
              <span className="text-xs tracking-widest text-dim uppercase">
                {meta?.ageLabel} yosh
                {chapter.year === current ? " · hozir" : ""}
              </span>
              <span className="mt-1 block font-serif text-3xl text-gold">{chapter.title}</span>
              <span className="mt-2 block text-sm text-dim">
                {chapter.blocks.length} bet · {formatStamp(chapter.lastEdited)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
