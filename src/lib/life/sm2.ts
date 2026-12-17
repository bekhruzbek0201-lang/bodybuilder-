import { addDays, format } from "date-fns";
import type { Flashcard } from "@/lib/life/types";

export function reviewCard(
  card: Pick<Flashcard, "ease" | "interval" | "reviews">,
  quality: number,
  now = new Date(),
): Pick<Flashcard, "ease" | "interval" | "dueDate" | "reviews"> {
  let ease = card.ease || 2.5;
  let interval = card.interval;
  let reviews = card.reviews;
  if (quality < 3) {
    reviews = 0;
    interval = 1;
  } else {
    if (reviews <= 0) interval = 1;
    else if (reviews === 1) interval = 6;
    else interval = Math.max(1, Math.round(interval * ease));
    reviews += 1;
    ease = ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
    if (ease < 1.3) ease = 1.3;
  }
  return {
    ease: Math.round(ease * 100) / 100,
    interval,
    reviews,
    dueDate: format(addDays(now, interval), "yyyy-MM-dd"),
  };
}
