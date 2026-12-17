import { addDays, format, parseISO } from "date-fns";
import { useLiveQuery } from "dexie-react-hooks";
import { Bookmark } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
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

const DRAFT = (id: string) => `15y:draft:${id}`;

function readDraft(id: string): DayEntry | null {
  try {
    const raw = localStorage.getItem(DRAFT(id));
    return raw ? (JSON.parse(raw) as DayEntry) : null;
  } catch {
    return null;
  }
}

function writeDraft(entry: DayEntry) {
  try {
    localStorage.setItem(DRAFT(entry.id), JSON.stringify({ ...entry, photos: [] }));
  } catch {
    // Quota (large photos) — IndexedDB save still runs.
  }
}

function clearDraft(id: string) {
  try {
    localStorage.removeItem(DRAFT(id));
  } catch {
    /* ignore */
  }
}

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
      // A draft newer than the stored row means the last save was interrupted (tab closed mid-typing).
      const draft = readDraft(id);
      if (draft && (draft.updatedAt ?? 0) > (day?.updatedAt ?? 0)) {
        skipSave.current = false;
        // Photos are not kept in the draft (size); take them from the stored row.
        setEntry({ ...draft, photos: day?.photos ?? [] });
      } else {
        clearDraft(id);
        setEntry(day ?? blank(id));
      }
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, [id]);

  const latest = useRef<DayEntry | null>(null);
  const pending = useRef(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");

  const flush = useCallback(async () => {
    if (!pending.current || !latest.current) return;
    pending.current = false;
    const row = { ...latest.current, updatedAt: Date.now() };
    try {
      await db.days.put(row);
      if (!pending.current) clearDraft(row.id);
      setSaveState("saved");
    } catch {
      pending.current = true;
      setSaveState("error");
    }
  }, []);

  useEffect(() => {
    if (!ready || !entry) return;
    latest.current = entry;
    if (skipSave.current) {
      skipSave.current = false;
      return;
    }
    pending.current = true;
    // Synchronous safety copy: survives an abrupt close before IndexedDB commits.
    writeDraft({ ...entry, updatedAt: Date.now() });
    setSaveState("saving");
    const timer = window.setTimeout(() => void flush(), 400);
    return () => window.clearTimeout(timer);
  }, [entry, ready, flush]);

  // Never lose the last keystrokes: flush on leave, tab hide and unmount.
  useEffect(() => {
    const onHide = () => void flush();
    window.addEventListener("pagehide", onHide);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      document.removeEventListener("visibilitychange", onHide);
      void flush();
    };
  }, [flush, id]);

  const yesterdayPlan = useLiveQuery(async () => {
    const prev = format(addDays(parseISO(id), -1), "yyyy-MM-dd");
    return (await db.days.get(prev))?.tomorrowTop ?? "";
  }, [id]);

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
      <Header
        title="Bet"
        back
        action={
          <span role="status" aria-live="polite" className={cn("pr-2 text-xs", saveState === "error" ? "text-danger" : "text-gold")}>
            {saveState === "saving" ? "Saqlanmoqda…" : saveState === "saved" ? "Saqlandi" : saveState === "error" ? "Saqlanmadi — qayta urinilmoqda" : ""}
          </span>
        }
      />
      <div className="grid gap-4 px-4">
        <p className="font-serif text-2xl capitalize">{formatLong(id)}</p>
        <DaySummary date={id} />
        {!entry && <p className="text-sm text-dim">Ochilmoqda…</p>}
        {entry && (
          <>
            {yesterdayPlan && (
              <p className="rounded-btn bg-surface-2 p-3 text-sm">
                <span className="text-dim">Kecha bugun uchun rejalashtirganing: </span>
                {yesterdayPlan}
              </p>
            )}
            <button
              type="button"
              aria-pressed={Boolean(entry.memorable)}
              onClick={() => setEntry({ ...entry, memorable: !entry.memorable })}
              className={cn(
                "flex min-h-11 items-center gap-2 rounded-btn border px-3 text-sm",
                entry.memorable ? "border-gold bg-gold/10 text-gold" : "border-line text-dim",
              )}
            >
              <Bookmark className={cn("size-4", entry.memorable && "fill-current")} />
              {entry.memorable ? "Esda qolarli kun — Xotiralar kitobida" : "Esda qolarli kun deb belgilash"}
            </button>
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
              label="Bugungi muhim voqealar"
              value={entry.events ?? ""}
              onChange={(event) => setEntry({ ...entry, events: event.target.value })}
            />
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
              label="Qiyinchilik va undan saboq"
              value={entry.challenges ?? ""}
              onChange={(event) => setEntry({ ...entry, challenges: event.target.value })}
            />
            <Textarea
              label="Ertaga eng muhimi"
              value={entry.tomorrowTop}
              onChange={(event) => setEntry({ ...entry, tomorrowTop: event.target.value })}
            />
            <label className="text-sm text-dim">
              Fikrlarim — erkin yozuv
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
