import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { Stars } from "@/components/ui/Stars";
import { Textarea } from "@/components/ui/Textarea";
import { db } from "@/lib/life/db";
import { todayISO } from "@/lib/life/date";
import { useToday } from "@/stores/useToday";
import { useUi } from "@/stores/useUi";

export function DayEndSheet() {
  const open = useToday((state) => state.dayEndOpen);
  const close = useToday((state) => state.closeDayEnd);
  const showToast = useUi((state) => state.showToast);
  const [gratitude, setGratitude] = useState("");
  const [learned, setLearned] = useState("");
  const [tomorrowTop, setTomorrowTop] = useState("");
  const [rating, setRating] = useState(0);

  useEffect(() => {
    if (!open) return;
    void db.days.get(todayISO()).then((day) => {
      setGratitude(day?.gratitude ?? "");
      setLearned(day?.learned ?? "");
      setTomorrowTop(day?.tomorrowTop ?? "");
      setRating(day?.rating ?? 0);
    });
  }, [open]);

  async function save() {
    const id = todayISO();
    const prev = await db.days.get(id);
    await db.days.put({
      id,
      rating,
      mood: prev?.mood ?? "",
      gratitude: gratitude.trim(),
      learned: learned.trim(),
      tomorrowTop: tomorrowTop.trim(),
      journal: prev?.journal ?? "",
      photos: prev?.photos ?? [],
    });
    showToast("Kun yopildi");
    close();
  }

  return (
    <Sheet open={open} onClose={close} title="Kunni yopish">
      <div className="grid gap-3 pb-3">
        <Textarea label="Bugun nimaga minnatdorsan?" value={gratitude} onChange={(event) => setGratitude(event.target.value)} />
        <Textarea label="Nima o'rganding?" value={learned} onChange={(event) => setLearned(event.target.value)} />
        <Textarea label="Ertaga eng muhim ish?" value={tomorrowTop} onChange={(event) => setTomorrowTop(event.target.value)} />
        <div>
          <p className="mb-1 text-sm text-dim">Kun bahosi</p>
          <Stars value={rating} onChange={setRating} />
        </div>
        <Button full onClick={() => void save()}>
          Saqlash
        </Button>
      </div>
    </Sheet>
  );
}
