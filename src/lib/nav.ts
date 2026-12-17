import {
  BookMarked,
  BookOpen,
  Bot,
  Brain,
  CalendarDays,
  CalendarRange,
  CheckSquare,
  Compass,
  Dumbbell,
  Flag,
  FolderKanban,
  GraduationCap,
  HeartHandshake,
  History,
  Landmark,
  Lightbulb,
  LineChart,
  Lock,
  Map,
  NotebookPen,
  PiggyBank,
  Repeat,
  Route,
  Scale,
  ScrollText,
  Settings,
  Sparkles,
  Sun,
  Target,
  Trophy,
  Users,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { useSyncExternalStore } from "react";

export interface NavLink {
  to: string;
  label: string;
  icon: LucideIcon;
  search?: Record<string, string>;
  /** Optional module that the user may hide. */
  module?: string;
}

export interface NavGroup {
  title: string;
  hint: string;
  links: NavLink[];
}

export const PRIMARY: NavLink[] = [
  { to: "/", label: "Bugun", icon: Sun },
  { to: "/compass", label: "Kompas", icon: Compass },
  { to: "/plan", label: "Reja", icon: CalendarRange },
  { to: "/journal", label: "Kundalik", icon: NotebookPen },
];

export const SYSTEMS: NavGroup[] = [
  {
    title: "Hayot kompasi",
    hint: "Qadriyat, orzu, qoida va qarorlar",
    links: [
      { to: "/compass", label: "Kompas", icon: Compass },
      { to: "/decisions", label: "Qarorlar", icon: Scale },
      { to: "/rules", label: "Qoidalar", icon: ScrollText },
      { to: "/bucket", label: "Orzular", icon: Flag },
      { to: "/map", label: "Hayot xaritasi", icon: Map },
    ],
  },
  {
    title: "Hayot rejasi",
    hint: "15 yil → yil → chorak → oy → hafta → kun",
    links: [
      { to: "/plan", label: "Reja", icon: CalendarRange, search: { tab: "life" } },
      { to: "/calendar", label: "Taqvim", icon: CalendarDays },
      { to: "/tasks", label: "Vazifalar", icon: CheckSquare },
      { to: "/review", label: "Haftalik sharh", icon: HeartHandshake },
    ],
  },
  {
    title: "Maqsad va odatlar",
    hint: "Maqsadlar, bosqichlar, odatlar",
    links: [
      { to: "/goals", label: "Maqsadlar", icon: Target },
      { to: "/habits", label: "Odatlar", icon: Repeat },
    ],
  },
  {
    title: "Hayot kundaligi",
    hint: "Har kunning yozuvi",
    links: [
      { to: "/journal", label: "Kundalik", icon: NotebookPen },
      { to: "/knowledge", label: "Bilim markazi", icon: Brain },
    ],
  },
  {
    title: "Xotiralar kitobi",
    hint: "Boblar, shu kuni, saboqlar",
    links: [
      { to: "/memories", label: "Xotiralar", icon: History },
      { to: "/book", label: "Hayot kitobi", icon: BookOpen },
      { to: "/timeline", label: "Hayot yo'li", icon: Route },
      { to: "/timeline", label: "Saboqlar", icon: Lightbulb, search: { view: "lessons" } },
      { to: "/achievements", label: "Yutuqlar", icon: Trophy },
    ],
  },
  {
    title: "Hayot tahlili",
    hint: "Savollarga javob beradigan statistika",
    links: [
      { to: "/stats", label: "Statistika", icon: LineChart },
      { to: "/assistant", label: "Yordamchi", icon: Bot },
    ],
  },
  {
    title: "Shaxsiy seyf",
    hint: "Muhim hujjat va ma'lumotlar",
    links: [
      { to: "/vault", label: "Seyf", icon: Lock },
      { to: "/portfolio", label: "Portfel", icon: Sparkles },
    ],
  },
  {
    title: "Modullar",
    hint: "Ixtiyoriy — keraksizini yashirish mumkin",
    links: [
      { to: "/education", label: "Ta'lim", icon: GraduationCap, module: "education" },
      { to: "/finance", label: "Moliya", icon: Wallet, module: "finance" },
      { to: "/savings", label: "Jamg'arma", icon: PiggyBank, module: "savings" },
      { to: "/health", label: "Salomatlik", icon: Dumbbell, module: "health" },
      { to: "/projects", label: "Loyihalar", icon: FolderKanban, module: "projects" },
      { to: "/skills", label: "Ko'nikmalar", icon: Wrench, module: "skills" },
      { to: "/people", label: "Odamlar", icon: Users, module: "people" },
      { to: "/books", label: "Kitoblar", icon: BookMarked, module: "books" },
      { to: "/ideas", label: "G'oyalar", icon: Lightbulb, module: "ideas" },
    ],
  },
];

export const SETTINGS_LINK: NavLink = { to: "/settings", label: "Sozlamalar", icon: Settings };
export const LandmarkIcon = Landmark;

// ---- module visibility ----
const KEY = "15y:hidden-modules";
const listeners = new Set<() => void>();
let cache: string | null = null;

function readRaw(): string {
  if (cache !== null) return cache;
  try {
    cache = localStorage.getItem(KEY) ?? "[]";
  } catch {
    cache = "[]";
  }
  return cache;
}

export function setModuleHidden(module: string, hidden: boolean) {
  const set = new Set(JSON.parse(readRaw()) as string[]);
  if (hidden) set.add(module);
  else set.delete(module);
  cache = JSON.stringify([...set]);
  localStorage.setItem(KEY, cache);
  for (const listener of listeners) listener();
}

export function useHiddenModules(): Set<string> {
  const raw = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    readRaw,
    () => "[]",
  );
  return new Set(JSON.parse(raw) as string[]);
}

export function isActive(path: string, to: string) {
  if (to === "/") return path === "/";
  return path === to || path.startsWith(`${to}/`);
}
