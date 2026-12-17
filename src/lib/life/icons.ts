import {
  Bike,
  BookOpen,
  Brain,
  Code,
  Coffee,
  Droplets,
  Dumbbell,
  Flame,
  Footprints,
  Heart,
  Languages,
  Leaf,
  Moon,
  Music,
  PenLine,
  Sun,
  type LucideIcon,
} from "lucide-react";

export const HABIT_ICONS: Record<string, LucideIcon> = {
  book: BookOpen,
  pen: PenLine,
  dumbbell: Dumbbell,
  water: Droplets,
  sleep: Moon,
  language: Languages,
  flame: Flame,
  heart: Heart,
  sun: Sun,
  music: Music,
  code: Code,
  bike: Bike,
  leaf: Leaf,
  coffee: Coffee,
  brain: Brain,
  run: Footprints,
};

export const HABIT_ICON_LABELS: Record<string, string> = {
  book: "Kitob",
  pen: "Yozish",
  dumbbell: "Mashq",
  water: "Suv",
  sleep: "Uyqu",
  language: "Til",
  flame: "Olov",
  heart: "Yurak",
  sun: "Quyosh",
  music: "Musiqa",
  code: "Kod",
  bike: "Velosiped",
  leaf: "Tabiat",
  coffee: "Qahva",
  brain: "Aql",
  run: "Yugurish",
};

export function habitIcon(name: string): LucideIcon {
  return HABIT_ICONS[name] ?? Flame;
}
