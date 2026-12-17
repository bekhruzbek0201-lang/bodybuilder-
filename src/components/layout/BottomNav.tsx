import { Link, useRouterState } from "@tanstack/react-router";
import { CheckSquare, Compass, LayoutGrid, NotebookPen, Sun } from "lucide-react";
import { cn } from "@/lib/cn";

const ITEMS = [
  { to: "/", label: "Bugun", icon: Sun },
  { to: "/plan", label: "Reja", icon: Compass },
  { to: "/tasks", label: "Vazifalar", icon: CheckSquare },
  { to: "/journal", label: "Kundalik", icon: NotebookPen },
  { to: "/more", label: "Yana", icon: LayoutGrid },
] as const;

function isActive(path: string, to: string) {
  if (to === "/") return path === "/";
  return path === to || path.startsWith(`${to}/`);
}

export function BottomNav() {
  const path = useRouterState({ select: (state) => state.location.pathname });
  return (
    <nav className="nav-safe fixed bottom-0 left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2 border-t border-line bg-surface/95 backdrop-blur-md">
      <ul className="grid grid-cols-5">
        {ITEMS.map((item) => {
          const active = isActive(path, item.to);
          const Icon = item.icon;
          return (
            <li key={item.to}>
              <Link
                to={item.to}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs",
                  active ? "text-gold" : "text-dim",
                )}
              >
                <Icon className="size-5" />
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
