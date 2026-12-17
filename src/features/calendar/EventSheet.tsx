import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { Input, Select } from "@/components/ui/Input";
import { Sheet } from "@/components/ui/Sheet";
import { Textarea } from "@/components/ui/Textarea";
import { activeAreas } from "@/lib/life/areas";
import { EVENT_KIND_LABEL, RECURRENCE_LABEL, REMIND_OPTIONS, minutesBetween } from "@/lib/life/calendar";
import { db, uid } from "@/lib/life/db";
import type { CalEvent, EventKind, Recurrence } from "@/lib/life/types";
import { useUi } from "@/stores/useUi";

export function EventSheet({ event, onClose }: { event: CalEvent | null; onClose: () => void }) {
  const [draft, setDraft] = useState<CalEvent | null>(event);
  const areas = useLiveQuery(() => db.areas.toArray(), [], []);
  const showToast = useUi((state) => state.showToast);
  const { confirm, dialog } = useConfirm();
  useEffect(() => setDraft(event), [event]);

  async function save() {
    if (!draft) return;
    const title = draft.title.trim();
    if (!title) return showToast("Nom kerak");
    if (draft.kind === "block" && (!draft.time || !draft.endTime)) return showToast("Vaqt bloki uchun boshlanish va tugash vaqti kerak");
    if (draft.time && draft.endTime && minutesBetween(draft.time, draft.endTime) === 0) return showToast("Tugash vaqti boshlanishdan keyin bo'lsin");
    if (draft.until && draft.until < draft.date) return showToast("Tugash sanasi boshlanishdan oldin bo'lmasin");
    const remind = draft.time ? draft.remind : draft.remind !== null && draft.remind >= 24 * 60 ? draft.remind : null;
    await db.events.put({ ...draft, title, remind, id: draft.id || uid(), updatedAt: Date.now() });
    showToast("Saqlandi");
    onClose();
  }

  async function remove() {
    if (!draft?.id) return;
    const ok = await confirm({
      title: "O'chirish",
      body: draft.recurrence === "none" ? "Bu yozuv o'chadi." : "Takrorlanuvchi tadbirning barcha takrorlari o'chadi.",
    });
    if (!ok) return;
    await db.events.delete(draft.id);
    onClose();
  }

  return (
    <Sheet open={event !== null} onClose={onClose} title={event?.id ? EVENT_KIND_LABEL[event.kind] : "Kalendarga qo'shish"}>
      {draft && (
        <form
          className="grid gap-3 pb-2"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <Input label="Nom" value={draft.title} autoFocus={!draft.id} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
          <Select label="Turi" value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value as EventKind })}>
            {(Object.keys(EVENT_KIND_LABEL) as EventKind[]).map((kind) => (
              <option key={kind} value={kind}>
                {EVENT_KIND_LABEL[kind]}
              </option>
            ))}
          </Select>
          <Input label="Sana" type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value || draft.date })} />
          <div className="grid grid-cols-2 gap-2">
            <Input label="Boshlanish" type="time" value={draft.time ?? ""} onChange={(e) => setDraft({ ...draft, time: e.target.value || null })} />
            <Input label="Tugash" type="time" value={draft.endTime ?? ""} onChange={(e) => setDraft({ ...draft, endTime: e.target.value || null })} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Select label="Takrorlanish" value={draft.recurrence} onChange={(e) => setDraft({ ...draft, recurrence: e.target.value as Recurrence })}>
              {(Object.keys(RECURRENCE_LABEL) as Recurrence[]).map((rule) => (
                <option key={rule} value={rule}>
                  {RECURRENCE_LABEL[rule]}
                </option>
              ))}
            </Select>
            {draft.recurrence !== "none" ? (
              <Input label="Qachongacha" type="date" value={draft.until ?? ""} onChange={(e) => setDraft({ ...draft, until: e.target.value || null })} />
            ) : (
              <span />
            )}
          </div>
          <Select
            label="Eslatma"
            value={draft.remind === null ? "" : String(draft.remind)}
            onChange={(e) => setDraft({ ...draft, remind: e.target.value === "" ? null : Number(e.target.value) })}
          >
            {REMIND_OPTIONS.filter((option) => draft.time || option.value === null || option.value >= 24 * 60).map((option) => (
              <option key={option.label} value={option.value === null ? "" : String(option.value)}>
                {option.label}
              </option>
            ))}
          </Select>
          <Select label="Hayot sohasi" value={draft.areaId ?? ""} onChange={(e) => setDraft({ ...draft, areaId: e.target.value || null })}>
            <option value="">Tanlanmagan</option>
            {activeAreas(areas ?? []).map((area) => (
              <option key={area.id} value={area.id}>
                {area.name}
              </option>
            ))}
          </Select>
          <Textarea label="Izoh" value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} />
          <Button type="submit" full>
            Saqlash
          </Button>
          {draft.id && (
            <Button variant="danger" full onClick={() => void remove()}>
              O'chirish
            </Button>
          )}
        </form>
      )}
      {dialog}
    </Sheet>
  );
}
