import { Link, useRouterState } from "@tanstack/react-router";
import { LayoutGrid } from "lucide-react";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n";
import { isActive, PRIMARY } from "@/lib/nav";

const ITEMS = [...PRIMARY, { to: "/more", label: "Yana", icon: LayoutGrid }];

export function BottomNav() {
  const path = useRouterState({ select: (state) => state.location.pathname });
  const t = useT();
  return (
    <nav
      aria-label="Asosiy bo'limlar"
      className="nav-safe fixed bottom-0 left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2 border-t border-line bg-surface/95 backdrop-blur-md lg:hidden"
    >
      <ul className="grid grid-cols-5">
        {ITEMS.map((item) => {
          const active = isActive(path, item.to);
          const Icon = item.icon;
          return (
            <li key={item.to}>
              <Link
                to={item.to}
                aria-current={active ? "page" : undefined}
                className={cn("flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs", active ? "text-gold" : "text-dim")}
              >
                <Icon className="size-5" aria-hidden />
                <span>{t(item.label)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
