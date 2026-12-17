import { AlertTriangle, Plus } from "lucide-react";
import { useState } from "react";
import { blankEvent, minutesBetween, overlaps } from "@/lib/life/calendar";
import type { CalEvent } from "@/lib/life/types";
import { AgendaList } from "@/features/calendar/AgendaList";
import { EventSheet } from "@/features/calendar/EventSheet";
import { useAgenda } from "@/features/calendar/useAgenda";

/** Time plan for one day: time blocks, timed events, tasks with a time. */
export function DaySchedule({ date, compact }: { date: string; compact?: boolean }) {
  const agenda = useAgenda(date, date);
  const [editing, setEditing] = useState<CalEvent | null>(null);
  const items = agenda ?? [];
  const timed = items.filter((item) => item.time);
  const allDay = items.filter((item) => !item.time && item.kind !== "task");
  const planned = timed.reduce((sum, item) => sum + minutesBetween(item.time, item.endTime), 0);
  const clashes = overlaps(timed);

  return (
    <div className="grid gap-2">
      {agenda === undefined ? (
        <p className="text-sm text-dim">Ochilmoqda…</p>
      ) : (
        <>
          {allDay.length > 0 && <AgendaList items={allDay} onEditEvent={setEditing} />}
          <AgendaList
            items={timed}
            onEditEvent={setEditing}
            empty={compact ? "Vaqt rejasi bo'sh. Kunning asosiy bloklarini qo'sh." : "Bu kun uchun vaqt bloklari yo'q."}
          />
          {planned > 0 && (
            <p className="text-xs text-dim tabular-nums">
              Rejalashtirilgan vaqt: {Math.floor(planned / 60)} soat {planned % 60 ? `${planned % 60} daqiqa` : ""}
              {planned > 12 * 60 && " — bu juda ko'p, dam olish uchun ham joy qoldir."}
            </p>
          )}
          {clashes.length > 0 && (
            <p className="flex items-start gap-2 rounded-btn border border-gold/40 bg-gold/10 p-2 text-xs">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-gold" />
              Vaqtlar ustma-ust tushgan: {clashes.map(([a, b]) => `"${a}" va "${b}"`).join("; ")}.
            </p>
          )}
        </>
      )}
      <button
        type="button"
        onClick={() => setEditing(blankEvent(date, "block"))}
        className="flex min-h-11 items-center justify-center gap-2 rounded-btn border border-dashed border-line text-sm text-gold"
      >
        <Plus className="size-4" />
        Vaqt bloki qo'shish
      </button>
      <EventSheet event={editing} onClose={() => setEditing(null)} />
    </div>
  );
}
