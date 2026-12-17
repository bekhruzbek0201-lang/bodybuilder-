import { addMonths, format, getDay, parseISO } from "date-fns";
import { uz } from "date-fns/locale";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { cn } from "@/lib/cn";
import { blankEvent, timeZoneName, type AgendaItem } from "@/lib/life/calendar";
import { addISO, formatLong, todayISO, weekStartISO } from "@/lib/life/date";
import { daysInRange, periodRange } from "@/lib/life/period";
import type { CalEvent } from "@/lib/life/types";
import { AGENDA_TONE, AgendaList } from "@/features/calendar/AgendaList";
import { EventSheet } from "@/features/calendar/EventSheet";
import { useAgenda } from "@/features/calendar/useAgenda";

const WEEKDAYS = ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"];

export function CalendarPage() {
  const today = todayISO();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [selected, setSelected] = useState(today);
  const [view, setView] = useState<"month" | "week">("month");
  const [editing, setEditing] = useState<CalEvent | null>(null);
  const { from, to } = periodRange("month", month);
  const weekFrom = weekStartISO(selected);
  const weekTo = addISO(weekFrom, 6);
  const rangeFrom = view === "month" ? from : weekFrom;
  const rangeTo = view === "month" ? to : weekTo;
  const agenda = useAgenda(rangeFrom, rangeTo);

  const byDay = useMemo(() => {
    const map: Record<string, AgendaItem[]> = {};
    for (const item of agenda ?? []) (map[item.date] ??= []).push(item);
    return map;
  }, [agenda]);

  const days = daysInRange(from, to);
  const offset = (getDay(parseISO(from)) + 6) % 7;

  function shift(step: number) {
    if (view === "month") {
      const next = format(addMonths(parseISO(`${month}-01`), step), "yyyy-MM");
      setMonth(next);
      setSelected(next === today.slice(0, 7) ? today : `${next}-01`);
    } else {
      const next = addISO(selected, step * 7);
      setSelected(next);
      setMonth(next.slice(0, 7));
    }
  }

  return (
    <div>
      <Header title="Kalendar" back />
      <div className="grid gap-4 px-4 pb-8">
        <div className="flex items-center justify-between gap-2">
          <div className="flex gap-2">
            <Chip active={view === "month"} onClick={() => setView("month")}>
              Oy
            </Chip>
            <Chip active={view === "week"} onClick={() => setView("week")}>
              Hafta
            </Chip>
          </div>
          <Button variant="ghost" onClick={() => setEditing(blankEvent(selected))}>
            <Plus className="size-4" />
            Qo'shish
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Oldingi" onClick={() => shift(-1)} className="grid size-11 place-items-center rounded-btn border border-line text-dim">
            <ChevronLeft className="size-5" />
          </button>
          <p className="min-w-0 flex-1 text-center font-serif text-2xl capitalize">
            {view === "month"
              ? format(parseISO(`${month}-01`), "LLLL yyyy", { locale: uz })
              : `${format(parseISO(weekFrom), "d MMM", { locale: uz })} – ${format(parseISO(weekTo), "d MMM", { locale: uz })}`}
          </p>
          <button type="button" aria-label="Keyingi" onClick={() => shift(1)} className="grid size-11 place-items-center rounded-btn border border-line text-dim">
            <ChevronRight className="size-5" />
          </button>
        </div>
        {(selected !== today || month !== today.slice(0, 7)) && (
          <button
            type="button"
            className="-mt-2 text-sm text-gold"
            onClick={() => {
              setSelected(today);
              setMonth(today.slice(0, 7));
            }}
          >
            Bugunga qaytish
          </button>
        )}

        {view === "month" ? (
          <div>
            <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[11px] text-dim">
              {WEEKDAYS.map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1" role="grid" aria-label="Oy kalendari">
              {Array.from({ length: offset }, (_, index) => (
                <span key={`pad-${index}`} />
              ))}
              {days.map((day) => {
                const items = byDay[day] ?? [];
                const kinds = [...new Set(items.map((item) => item.kind))].slice(0, 4);
                return (
                  <button
                    key={day}
                    type="button"
                    role="gridcell"
                    aria-selected={day === selected}
                    aria-label={`${formatLong(day)}, ${items.length} ta yozuv`}
                    onClick={() => setSelected(day)}
                    className={cn(
                      "flex aspect-square flex-col items-center justify-center gap-1 rounded-[10px] border text-sm tabular-nums transition duration-150",
                      day === selected ? "border-gold bg-gold/15" : "border-transparent bg-surface-2 hover:border-line",
                      day === today && "font-semibold text-gold",
                    )}
                  >
                    {Number(day.slice(8))}
                    <span className="flex h-1.5 gap-0.5">
                      {kinds.map((kind) => (
                        <span key={kind} className={cn("size-1.5 rounded-full", AGENDA_TONE[kind])} />
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {view === "month" ? (
          <section className="grid gap-2" aria-live="polite">
            <h2 className="font-serif text-2xl capitalize">{formatLong(selected)}</h2>
            {agenda === undefined ? <p className="text-sm text-dim">Ochilmoqda…</p> : <AgendaList items={byDay[selected] ?? []} onEditEvent={setEditing} />}
          </section>
        ) : (
          <div className="grid gap-4">
            {daysInRange(weekFrom, weekTo).map((day) => (
              <section key={day} className="grid gap-1.5">
                <div className="flex items-baseline justify-between">
                  <h2 className={cn("font-serif text-xl capitalize", day === today && "text-gold")}>{formatLong(day)}</h2>
                  <button type="button" className="min-h-9 text-sm text-gold" onClick={() => setEditing(blankEvent(day))}>
                    + Qo'shish
                  </button>
                </div>
                <AgendaList items={byDay[day] ?? []} onEditEvent={setEditing} empty="Bo'sh kun." />
              </section>
            ))}
          </div>
        )}
        <p className="text-xs text-dim">
          Vaqt mintaqasi: {timeZoneName()}. Barcha sanalar shu qurilma vaqti bo'yicha. Tug'ilgan kunlar "Odamlar"dan, muddatlar
          vazifa va maqsadlardan avtomatik olinadi.
        </p>
      </div>
      <EventSheet event={editing} onClose={() => setEditing(null)} />
    </div>
  );
}
