import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { db } from "@/lib/life/db";
import { todayISO } from "@/lib/life/date";
import { reviewCard } from "@/lib/life/sm2";
import type { Flashcard } from "@/lib/life/types";
import { useUi } from "@/stores/useUi";

const GRADES = [
  { label: "Qayta", quality: 1 },
  { label: "Qiyin", quality: 3 },
  { label: "Yaxshi", quality: 4 },
  { label: "Oson", quality: 5 },
] as const;

export function FlashcardReview({ cards }: { cards: Flashcard[] }) {
  const showToast = useUi((state) => state.showToast);
  const today = todayISO();
  const due = useMemo(
    () => cards.filter((card) => card.dueDate <= today).sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [cards, today],
  );
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const card = due[Math.min(index, Math.max(due.length - 1, 0))];

  async function grade(quality: number) {
    if (!card) return;
    const next = reviewCard(card, quality);
    await db.flashcards.update(card.id, next);
    showToast("Saqlandi");
    setFlipped(false);
    setIndex(0);
  }

  if (!card) {
    return <p className="text-sm text-dim">Bugun takrorlash yo'q. Yangi kartochka qo'sh yoki ertaga qayt.</p>;
  }

  return (
    <div className="grid gap-3">
      <p className="text-xs text-dim">
        {due.length} ta navbatda · {card.deck}
      </p>
      <button
        type="button"
        onClick={() => setFlipped(true)}
        className="min-h-40 rounded-card border border-line bg-surface-2 p-5 text-left"
      >
        <p className="font-serif text-3xl">{flipped ? card.back : card.front}</p>
        {!flipped && <p className="mt-3 text-sm text-gold">Javobni ko'rish</p>}
      </button>
      {flipped && (
        <div className="grid grid-cols-2 gap-2">
          {GRADES.map((item) => (
            <Button
              key={item.label}
              variant={item.quality < 3 ? "danger" : "ghost"}
              onClick={() => void grade(item.quality)}
            >
              {item.label}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
