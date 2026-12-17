import { ImagePlus, LetterText, Quote, Text, Timer } from "lucide-react";

const ITEMS = [
  { type: "text", label: "Matn", icon: Text },
  { type: "image", label: "Rasm", icon: ImagePlus },
  { type: "quote", label: "Iqtibos", icon: Quote },
  { type: "letter", label: "Xat", icon: LetterText },
  { type: "capsule", label: "Kapsula", icon: Timer },
] as const;

export function BlockPicker({
  onPick,
}: {
  onPick: (type: (typeof ITEMS)[number]["type"]) => void;
}) {
  return (
    <div className="grid grid-cols-5 gap-2">
      {ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.type}
            type="button"
            onClick={() => onPick(item.type)}
            className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-btn border border-line bg-surface text-xs text-dim"
          >
            <Icon className="size-4 text-gold" />
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
