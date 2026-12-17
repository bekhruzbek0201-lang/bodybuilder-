import { useLiveQuery } from "dexie-react-hooks";
import { ChevronLeft, ChevronRight, Info } from "lucide-react";
import { useEffect, useState } from "react";
import { Header } from "@/components/layout/Header";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { cn } from "@/lib/cn";
import { buildReport, type Report } from "@/lib/life/analytics";
import { db } from "@/lib/life/db";
import { periodKey, periodTitle, shiftKey } from "@/lib/life/period";
import type { PeriodKind } from "@/lib/life/types";

const KINDS: { id: PeriodKind; label: string }[] = [
  { id: "week", label: "Hafta" },
  { id: "month", label: "Oy" },
  { id: "quarter", label: "Chorak" },
  { id: "year", label: "Yil" },
];

export function StatsPage() {
  const [kind, setKind] = useState<PeriodKind>("week");
  const [key, setKey] = useState(() => periodKey("week", new Date()));
  const [report, setReport] = useState<Report | null>(null);
  const version = useLiveQuery(
    async () => [await db.tasks.count(), await db.habitLogs.count(), await db.days.count(), await db.events.count(), await db.transactions.count()].join(":"),
    [],
    "",
  );
  const current = periodKey(kind, new Date());

  useEffect(() => {
    let alive = true;
    void buildReport(kind, key).then((next) => alive && setReport(next));
    return () => {
      alive = false;
    };
  }, [kind, key, version]);

  const enough = report?.answers.filter((answer) => answer.enough) ?? [];
  const missing = report?.answers.filter((answer) => !answer.enough) ?? [];

  return (
    <div>
      <Header title="Tahlil" />
      <div className="grid gap-4 px-4 pb-8">
        <div role="tablist" aria-label="Hisobot davri" className="grid grid-cols-4 rounded-btn border border-line bg-surface p-1">
          {KINDS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={kind === item.id}
              onClick={() => {
                setKind(item.id);
                setKey(periodKey(item.id, new Date()));
              }}
              className={cn("min-h-10 rounded-[10px] text-sm", kind === item.id ? "bg-gold font-medium text-ink" : "text-dim")}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Oldingi davr" onClick={() => setKey(shiftKey(kind, key, -1))} className="grid size-11 place-items-center rounded-btn border border-line">
            <ChevronLeft className="size-5" />
          </button>
          <p className="min-w-0 flex-1 truncate text-center font-serif text-xl capitalize">{periodTitle(kind, key)}</p>
          <button
            type="button"
            aria-label="Keyingi davr"
            disabled={key >= current}
            onClick={() => setKey(shiftKey(kind, key, 1))}
            className="grid size-11 place-items-center rounded-btn border border-line disabled:opacity-30"
          >
            <ChevronRight className="size-5" />
          </button>
        </div>

        {!report && <p className="text-sm text-dim">Hisoblanmoqda…</p>}
        {report && report.elapsed === 0 && <p className="text-sm text-dim">Bu davr hali boshlanmagan.</p>}
        {report && report.elapsed > 0 && (
          <>
            {report.ratings.some((row) => row.rating > 0) && (
              <section aria-label="Kun baholari" className="rounded-card border border-line bg-surface p-3">
                <p className="mb-2 text-xs text-dim">Kun baholari</p>
                <div className="flex h-16 items-end gap-[2px]">
                  {report.ratings.map((row) => (
                    <span
                      key={row.date}
                      title={`${row.date}: ${row.rating || "baholanmagan"}`}
                      className={cn("min-w-[2px] flex-1 rounded-t-sm", row.rating ? "bg-gold" : "bg-surface-2")}
                      style={{ height: `${row.rating ? row.rating * 20 : 6}%` }}
                    />
                  ))}
                </div>
              </section>
            )}
            {enough.map((answer) => (
              <section key={answer.id} className="rounded-card border border-line bg-surface p-4">
                <h2 className="font-serif text-xl">{answer.question}</h2>
                <p className="mt-1 text-sm">{answer.answer}</p>
                {answer.rows && answer.rows.length > 0 && (
                  <ul className="mt-3 grid gap-2">
                    {answer.rows.map((row) => (
                      <li key={row.label} className="grid gap-1">
                        <div className="flex justify-between gap-3 text-sm">
                          <span className="min-w-0 truncate">{row.label}</span>
                          <span className="shrink-0 text-dim tabular-nums">{row.value}</span>
                        </div>
                        {row.pct !== undefined && <ProgressBar value={row.pct} />}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
            {missing.length > 0 && (
              <section className="rounded-card border border-dashed border-line p-4">
                <p className="flex items-center gap-2 text-sm text-dim">
                  <Info className="size-4" />
                  Ma'lumot yetarli emas — taxmin qilmaymiz
                </p>
                <ul className="mt-2 grid gap-2">
                  {missing.map((answer) => (
                    <li key={answer.id} className="text-sm">
                      <span className="font-medium">{answer.question}</span>
                      <span className="block text-dim">{answer.answer}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
