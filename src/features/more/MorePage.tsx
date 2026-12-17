import { Link } from "@tanstack/react-router";
import {
  BookMarked,
  BookOpen,
  CalendarRange,
  History,
  Repeat,
  Compass,
  Dumbbell,
  Flag,
  GraduationCap,
  HeartHandshake,
  Lightbulb,
  LineChart,
  Lock,
  NotebookPen,
  ScrollText,
  Settings,
  Sparkles,
  Target,
  Trophy,
  Users,
  Wallet,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Avatar } from "@/components/ui/Avatar";
import { useSettings } from "@/stores/useSettings";

const LINKS = [
  { to: "/memories", label: "Xotiralar", icon: History },
  { to: "/habits", label: "Odatlar", icon: Repeat },
  { to: "/book", label: "Hayot kitobi", icon: BookOpen },
  { to: "/journal", label: "Kundalik", icon: NotebookPen },
  { to: "/goals", label: "Maqsadlar", icon: Target },
  { to: "/map", label: "Xarita", icon: Compass },
  { to: "/finance", label: "Moliya", icon: Wallet },
  { to: "/education", label: "Ta'lim", icon: GraduationCap },
  { to: "/health", label: "Salomatlik", icon: Dumbbell },
  { to: "/stats", label: "Statistika", icon: LineChart },
  { to: "/portfolio", label: "Portfel", icon: Sparkles },
  { to: "/vault", label: "Seyf", icon: Lock },
  { to: "/books", label: "Kitoblar", icon: BookMarked },
  { to: "/ideas", label: "G'oyalar", icon: Lightbulb },
  { to: "/bucket", label: "Orzular", icon: Flag },
  { to: "/people", label: "Odamlar", icon: Users },
  { to: "/achievements", label: "Yutuqlar", icon: Trophy },
  { to: "/rules", label: "Qoidalar", icon: ScrollText },
  { to: "/review", label: "Haftalik sharh", icon: HeartHandshake },
  { to: "/settings", label: "Sozlamalar", icon: Settings },
] as const;

export function MorePage() {
  const name = useSettings((state) => state.userName);
  return (
    <div>
      <Header title="Yana" />
      <div className="px-4">
        <div className="mb-4 flex items-center gap-3">
          <Avatar name={name} />
          <div>
            <p className="font-serif text-2xl">{name}</p>
            <p className="text-sm text-dim">Shaxsiy kitob</p>
          </div>
        </div>
        <Link
          to="/plan"
          search={{ tab: "year" }}
          className="mb-3 flex items-center gap-3 rounded-card border border-gold/50 bg-surface p-4 transition duration-200 hover:shadow-gold"
        >
          <CalendarRange className="size-6 text-gold" />
          <div>
            <p className="font-serif text-xl">Yillik reja va sharh</p>
            <p className="text-sm text-dim">Yil mavzusi, 12 oy natijasi, katta maqsadlar</p>
          </div>
        </Link>
        <div className="grid grid-cols-2 gap-3">
          {LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="flex min-h-20 flex-col justify-between rounded-card border border-line bg-surface p-3 transition duration-200 hover:shadow-gold"
              >
                <Icon className="size-5 text-gold" />
                <span className="mt-3">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
