import { Link, useRouterState } from "@tanstack/react-router";
import { Plus, Search } from "lucide-react";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n";
import { isActive, PRIMARY, SETTINGS_LINK, SYSTEMS, useHiddenModules, type NavLink } from "@/lib/nav";
import { useUi } from "@/stores/useUi";

function Item({ link, path }: { link: NavLink; path: string }) {
  const t = useT();
  const active = isActive(path, link.to) && !link.search?.view;
  const Icon = link.icon;
  return (
    <Link
      to={link.to}
      search={link.search as never}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-9 items-center gap-2.5 rounded-btn px-2.5 text-sm transition-colors",
        active ? "bg-surface-2 text-gold" : "text-dim hover:bg-surface-2 hover:text-text",
      )}
    >
      <Icon className="size-4 shrink-0" aria-hidden />
      <span className="truncate">{t(link.label)}</span>
    </Link>
  );
}

/** Desktop navigation (lg and wider). Mobile uses the bottom bar and the "Yana" page. */
export function Sidebar() {
  const path = useRouterState({ select: (state) => state.location.pathname });
  const hidden = useHiddenModules();
  const setSearchOpen = useUi((state) => state.setSearchOpen);
  const setQuickOpen = useUi((state) => state.setQuickOpen);
  const t = useT();
  return (
    <aside aria-label="Bo'limlar" className="sidebar hidden lg:flex">
      <Link to="/" className="mb-4 flex items-baseline gap-2 px-2.5 pt-5">
        <span className="font-serif text-3xl text-gold">15</span>
        <span className="font-serif text-lg">Hayot Kitobi</span>
      </Link>
      <div className="mb-3 grid grid-cols-2 gap-2 px-1">
        <button type="button" onClick={() => setQuickOpen(true)} className="flex min-h-9 items-center justify-center gap-1.5 rounded-btn bg-gold text-sm text-ink">
          <Plus className="size-4" aria-hidden /> {t("Tez qo'shish")}
        </button>
        <button type="button" onClick={() => setSearchOpen(true)} className="flex min-h-9 items-center justify-center gap-1.5 rounded-btn border border-line text-sm text-dim">
          <Search className="size-4" aria-hidden /> {t("Qidirish")}
        </button>
      </div>
      <nav className="grid gap-4 overflow-y-auto px-1 pb-6">
        <div className="grid gap-0.5">
          {PRIMARY.map((link) => (
            <Item key={link.to} link={link} path={path} />
          ))}
        </div>
        {SYSTEMS.map((group) => {
          const links = group.links.filter((link) => !link.module || !hidden.has(link.module));
          if (!links.length) return null;
          return (
            <div key={group.title} className="grid gap-0.5">
              <p className="px-2.5 pb-1 text-[11px] tracking-widest text-gold uppercase">{t(group.title)}</p>
              {links.map((link) => (
                <Item key={link.label} link={link} path={path} />
              ))}
            </div>
          );
        })}
        <Item link={SETTINGS_LINK} path={path} />
      </nav>
    </aside>
  );
}
