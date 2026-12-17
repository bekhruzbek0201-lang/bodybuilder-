import {
  BookOpen,
  Briefcase,
  Circle,
  Dumbbell,
  Globe,
  Heart,
  Home,
  Music,
  Palette,
  Sparkles,
  Sprout,
  Sun,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { LifeArea } from "@/lib/life/types";

export const AREA_ICONS: Record<string, LucideIcon> = {
  book: BookOpen,
  briefcase: Briefcase,
  dumbbell: Dumbbell,
  wallet: Wallet,
  heart: Heart,
  sprout: Sprout,
  sparkles: Sparkles,
  sun: Sun,
  users: Users,
  home: Home,
  globe: Globe,
  music: Music,
  palette: Palette,
};

export const AREA_ICON_LABELS: Record<string, string> = {
  book: "Kitob",
  briefcase: "Ish",
  dumbbell: "Sport",
  wallet: "Hamyon",
  heart: "Yurak",
  sprout: "O'sish",
  sparkles: "Ijod",
  sun: "Quyosh",
  users: "Odamlar",
  home: "Uy",
  globe: "Dunyo",
  music: "Musiqa",
  palette: "San'at",
};

export const AREA_COLORS = ["#D4AF37", "#7C9CBF", "#46A758", "#C4A484", "#E58A8A", "#9C8ADE", "#E8C86A", "#6FB7B7"];

export function areaIcon(name: string): LucideIcon {
  return AREA_ICONS[name] ?? Circle;
}

export function activeAreas(areas: LifeArea[]): LifeArea[] {
  return areas.filter((area) => !area.archived).sort((a, b) => a.order - b.order);
}

/** How "filled in" an area is — helps the user see where reflection is missing. */
export function areaCompleteness(area: LifeArea): number {
  const parts = [area.current, area.desired, area.goal, area.nextStep].filter((part) => part.trim()).length;
  return Math.round((parts / 4) * 100);
}
