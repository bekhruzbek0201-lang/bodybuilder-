import { useLiveQuery } from "dexie-react-hooks";
import { addDays, format } from "date-fns";
import { useEffect, useRef, useState } from "react";
import { Header } from "@/components/layout/Header";
import { Input } from "@/components/ui/Input";
import { db } from "@/lib/life/db";
import { todayISO } from "@/lib/life/date";
import { useUi } from "@/stores/useUi";
import { HealthRing } from "@/features/health/HealthRing";

export function HealthPage() {
  const today = todayISO();
  const logs = useLiveQuery(() => db.healthLogs.toArray(), [], []);
  const showToast = useUi((state) => state.showToast);
  const [sleep, setSleep] = useState("7");
  const [water, setWater] = useState("0");
  const [exercise, setExercise] = useState("0");
  const [mood, setMood] = useState("3");
  const [note, setNote] = useState("");
  const [ready, setReady] = useState(false);
  const skipSave = useRef(true);

  useEffect(() => {
    skipSave.current = true;
    setReady(false);
    void db.healthLogs.get(today).then((log) => {
      if (log) {
        setSleep(String(log.sleep));
        setWater(String(log.water));
        setExercise(String(log.exercise));
        setMood(String(log.mood));
        setNote(log.note);
      }
      setReady(true);
    });
  }, [today]);

  useEffect(() => {
    if (!ready) return;
    if (skipSave.current) {
      skipSave.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      void db.healthLogs
        .put({
          id: today,
          date: today,
          sleep: Number(sleep) || 0,
          water: Number(water) || 0,
          exercise: Number(exercise) || 0,
          mood: Number(mood) || 0,
          note: note.trim(),
        })
        .then(() => showToast("Saqlandi"));
    }, 500);
    return () => window.clearTimeout(timer);
  }, [sleep, water, exercise, mood, note, ready, today, showToast]);

  const weekStart = format(addDays(new Date(), -6), "yyyy-MM-dd");
  const week = (logs ?? []).filter((log) => log.date >= weekStart && log.date <= today);
  const avg = (key: "sleep" | "water" | "exercise" | "mood") =>
    week.length ? week.reduce((sum, log) => sum + log[key], 0) / week.length : 0;

  const rested = week.filter((log) => log.sleep >= 7);
  const tired = week.filter((log) => log.sleep < 7);
  const avgMood = (list: typeof week) =>
    list.length ? list.reduce((sum, log) => sum + log.mood, 0) / list.length : 0;
  const hint =
    week.length >= 4
      ? rested.length && tired.length
        ? `Uyqu 7 soatdan ko'p bo'lsa kayfiyat o'rtacha ${avgMood(rested).toFixed(1)}, aks holda ${avgMood(tired).toFixed(1)}.`
        : "Yana bir necha xil kun yozilsa, uyqu va kayfiyat bog'liqligi aniqroq chiqadi."
      : "To'rt kundan keyin uyqu va kayfiyat haqida ishora chiqadi.";

  return (
    <div>
      <Header title="Salomatlik" back />
      <div className="grid gap-5 px-4">
        <section className="grid grid-cols-3 gap-2 rounded-card border border-line bg-surface p-4">
          <HealthRing label="Uyqu" value={avg("sleep")} max={8} unit="soat" />
          <HealthRing label="Suv" value={avg("water")} max={8} unit="stakan" />
          <HealthRing label="Mashq" value={avg("exercise")} max={30} unit="daq." />
        </section>
        <section className="grid gap-3">
          <h2 className="font-serif text-2xl">Bugun</h2>
          <Input label="Uyqu (soat)" inputMode="decimal" value={sleep} onChange={(event) => setSleep(event.target.value)} />
          <Input label="Suv (stakan)" inputMode="numeric" value={water} onChange={(event) => setWater(event.target.value)} />
          <Input
            label="Mashq (daqiqa)"
            inputMode="numeric"
            value={exercise}
            onChange={(event) => setExercise(event.target.value)}
          />
          <label className="text-sm text-dim">
            Kayfiyat ({mood})
            <input
              type="range"
              min={1}
              max={5}
              value={mood}
              onChange={(event) => setMood(event.target.value)}
              className="mt-2 w-full accent-[var(--gold)]"
            />
          </label>
          <Input label="Izoh" value={note} onChange={(event) => setNote(event.target.value)} />
        </section>
        <p className="rounded-card border border-line bg-surface p-4 text-sm text-dim">{hint}</p>
      </div>
    </div>
  );
}
