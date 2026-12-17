import { ArrowDown, ArrowUp } from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { saveWidgets, TODAY_WIDGETS, useWidgets } from "@/lib/life/widgets";

export function TodayWidgetsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const prefs = useWidgets();
  const label = (id: string) => TODAY_WIDGETS.find((widget) => widget.id === id)?.label ?? id;

  function move(index: number, delta: number) {
    const next = [...prefs];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    saveWidgets(next);
  }

  return (
    <Sheet open={open} onClose={onClose} title="Bugun sahifasi">
      <p className="mb-3 text-sm text-dim">Faqat kerakli bo'limlarni qoldir va tartibini o'zgartir.</p>
      <ul className="grid gap-2">
        {prefs.map((pref, index) => (
          <li key={pref.id} className="flex items-center gap-2 rounded-btn border border-line px-3">
            <label className="flex min-h-12 flex-1 items-center gap-3">
              <input
                type="checkbox"
                className="size-5 accent-[var(--gold)]"
                checked={pref.on}
                onChange={(event) => saveWidgets(prefs.map((row) => (row.id === pref.id ? { ...row, on: event.target.checked } : row)))}
              />
              {label(pref.id)}
            </label>
            <button type="button" aria-label={`${label(pref.id)}: yuqoriga`} className="grid size-10 place-items-center text-dim disabled:opacity-30" disabled={index === 0} onClick={() => move(index, -1)}>
              <ArrowUp className="size-4" />
            </button>
            <button
              type="button"
              aria-label={`${label(pref.id)}: pastga`}
              className="grid size-10 place-items-center text-dim disabled:opacity-30"
              disabled={index === prefs.length - 1}
              onClick={() => move(index, 1)}
            >
              <ArrowDown className="size-4" />
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
