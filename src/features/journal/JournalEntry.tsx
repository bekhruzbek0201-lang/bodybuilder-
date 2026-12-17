import { useEffect, useRef, useState } from "react";
import { Header } from "@/components/layout/Header";
import { Chip } from "@/components/ui/Chip";
import { Stars } from "@/components/ui/Stars";
import { DaySummary } from "@/features/journal/DaySummary";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { Textarea } from "@/components/ui/Textarea";
import { MOODS } from "@/lib/life/constants";
import { db } from "@/lib/life/db";
import { formatLong, todayISO } from "@/lib/life/date";
import { compressImage } from "@/lib/life/image";
import type { DayEntry } from "@/lib/life/types";
import { useUi } from "@/stores/useUi";

function blank(id: string): DayEntry {
  return {
    id,
    rating: 0,
    mood: "",
    gratitude: "",
    learned: "",
    tomorrowTop: "",
    journal: "",
    photos: [],
  };
}

export function JournalEntry({ date }: { date: string }) {
  const id = date === "today" ? todayISO() : date;
  const showToast = useUi((state) => state.showToast);
  const [entry, setEntry] = useState<DayEntry | null>(null);
  const [ready, setReady] = useState(false);
  const { confirm, dialog } = useConfirm();
  const skipSave = useRef(true);

  useEffect(() => {
    let alive = true;
    skipSave.current = true;
    setReady(false);
    void db.days.get(id).then((day) => {
      if (!alive) return;
      setEntry(day ?? blank(id));
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, [id]);

  useEffect(() => {
    if (!ready || !entry) return;
    if (skipSave.current) {
      skipSave.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      void db.days.put(entry).then(() => showToast("Saqlandi"));
    }, 500);
    return () => window.clearTimeout(timer);
  }, [entry, ready, showToast]);

  async function addPhotos(files: FileList | null) {
    if (!files || !entry) return;
    try {
      const photos = [...entry.photos];
      for (const file of files) photos.push(await compressImage(file));
      setEntry({ ...entry, photos });
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Rasm qo'shilmadi");
    }
  }

  async function removePhoto(index: number) {
    if (!entry) return;
    const ok = await confirm({
      title: "Rasmni o'chirish",
      body: "Bu rasm betdan o'chadi.",
    });
    if (!ok) return;
    setEntry({ ...entry, photos: entry.photos.filter((_, photoIndex) => photoIndex !== index) });
  }

  return (
    <div>
      <Header title="Bet" back />
      <div className="grid gap-4 px-4">
        <p className="font-serif text-2xl capitalize">{formatLong(id)}</p>
        <DaySummary date={id} />
        {!entry && <p className="text-sm text-dim">Ochilmoqda…</p>}
        {entry && (
          <>
            <div>
              <p className="mb-1 text-sm text-dim">Kun bahosi</p>
              <Stars value={entry.rating} onChange={(rating) => setEntry({ ...entry, rating })} />
            </div>
            <div>
              <p className="mb-2 text-sm text-dim">Kayfiyat</p>
              <div className="flex flex-wrap gap-2">
                {MOODS.map((mood) => (
                  <Chip
                    key={mood}
                    active={entry.mood === mood}
                    onClick={() => setEntry({ ...entry, mood: entry.mood === mood ? "" : mood })}
                  >
                    {mood}
                  </Chip>
                ))}
              </div>
            </div>
            <Textarea
              label="Minnatdorlik"
              value={entry.gratitude}
              onChange={(event) => setEntry({ ...entry, gratitude: event.target.value })}
            />
            <Textarea
              label="O'rgangan narsam"
              value={entry.learned}
              onChange={(event) => setEntry({ ...entry, learned: event.target.value })}
            />
            <Textarea
              label="Ertaga eng muhimi"
              value={entry.tomorrowTop}
              onChange={(event) => setEntry({ ...entry, tomorrowTop: event.target.value })}
            />
            <label className="text-sm text-dim">
              Erkin yozuv
              <textarea
                value={entry.journal}
                onChange={(event) => setEntry({ ...entry, journal: event.target.value })}
                className="ruled mt-1.5 min-h-48 w-full rounded-card border border-line bg-surface-2 px-4 py-2 font-hand text-2xl text-text outline-none focus:border-gold"
              />
            </label>
            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm text-dim">Rasmlar</p>
                <label className="min-h-11 cursor-pointer rounded-btn border border-line px-3 py-2 text-sm text-gold">
                  Qo'shish
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(event) => {
                      void addPhotos(event.target.files);
                      event.target.value = "";
                    }}
                  />
                </label>
              </div>
              {entry.photos.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {entry.photos.map((photo, index) => (
                    <button key={`${index}-${photo.length}`} type="button" onClick={() => void removePhoto(index)}>
                      <img src={photo} alt="" className="aspect-square w-full rounded-btn object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
      {dialog}
    </div>
  );
}
