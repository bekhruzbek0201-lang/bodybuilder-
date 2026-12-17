import { Star } from "lucide-react";
import { cn } from "@/lib/cn";

export function Stars({
  value,
  onChange,
}: {
  value: number;
  onChange?: (value: number) => void;
}) {
  return (
    <div className="flex" role="radiogroup" aria-label="Kun bahosi">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={star === value}
          aria-label={`${star} yulduz`}
          disabled={!onChange}
          onClick={() => onChange?.(star)}
          className="grid size-11 place-items-center"
        >
          <Star className={cn("size-6", star <= value ? "fill-gold text-gold" : "text-dim")} />
        </button>
      ))}
    </div>
  );
}
