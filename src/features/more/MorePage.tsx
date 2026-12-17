import { Link } from "@tanstack/react-router";
import { Eye, EyeOff, Settings } from "lucide-react";
import { useState } from "react";
import { Header } from "@/components/layout/Header";
import { Avatar } from "@/components/ui/Avatar";
import { useT } from "@/lib/i18n";
import { setModuleHidden, SYSTEMS, useHiddenModules } from "@/lib/nav";
import { useSettings } from "@/stores/useSettings";

export function MorePage() {
  const name = useSettings((state) => state.userName);
  const hidden = useHiddenModules();
  const [editing, setEditing] = useState(false);
  const t = useT();
  return (
    <div>
      <Header title={t("Yana")} />
      <div className="grid gap-5 px-4 pb-6">
        <Link to="/settings" className="flex items-center gap-3 rounded-card border border-line bg-surface p-3">
          <Avatar name={name} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-serif text-2xl">{name}</p>
            <p className="text-sm text-dim">Profil, xavfsizlik, nusxa</p>
          </div>
          <Settings className="size-5 text-dim" aria-hidden />
        </Link>
        {SYSTEMS.map((group) => {
          const isModules = group.title === "Modullar";
          const links = group.links.filter((link) => editing || !link.module || !hidden.has(link.module));
          return (
            <section key={group.title} aria-labelledby={`sys-${group.title}`}>
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <div>
                  <h2 id={`sys-${group.title}`} className="font-serif text-2xl">
                    {t(group.title)}
                  </h2>
                  <p className="text-xs text-dim">{group.hint}</p>
                </div>
                {isModules && (
                  <button type="button" onClick={() => setEditing((value) => !value)} className="min-h-11 px-2 text-sm text-gold">
                    {editing ? "Tayyor" : "Sozlash"}
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {links.map((item) => {
                  const Icon = item.icon;
                  const off = Boolean(item.module && hidden.has(item.module));
                  if (editing && item.module) {
                    return (
                      <button
                        key={item.label}
                        type="button"
                        aria-pressed={!off}
                        onClick={() => setModuleHidden(item.module!, !off)}
                        className="flex min-h-16 items-center justify-between rounded-card border border-line bg-surface p-3 text-left"
                      >
                        <span className={off ? "text-dim line-through" : ""}>{t(item.label)}</span>
                        {off ? <EyeOff className="size-4 text-dim" aria-hidden /> : <Eye className="size-4 text-gold" aria-hidden />}
                      </button>
                    );
                  }
                  return (
                    <Link
                      key={item.label}
                      to={item.to}
                      search={item.search as never}
                      className="flex min-h-16 flex-col justify-between rounded-card border border-line bg-surface p-3 transition duration-200 hover:shadow-gold"
                    >
                      <Icon className="size-5 text-gold" aria-hidden />
                      <span className="mt-2 text-sm">{t(item.label)}</span>
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
