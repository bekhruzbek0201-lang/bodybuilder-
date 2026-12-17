import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

/** Consistent section heading with an optional link or action on the right. */
export function Section({
  title,
  hint,
  to,
  linkLabel = "Barchasi",
  action,
  children,
  id,
}: {
  title: string;
  hint?: string;
  to?: string;
  linkLabel?: string;
  action?: ReactNode;
  children: ReactNode;
  id?: string;
}) {
  return (
    <section className="grid gap-2" id={id} aria-label={title}>
      <div className="flex items-baseline justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-serif text-2xl leading-tight">{title}</h2>
          {hint && <p className="text-sm text-dim">{hint}</p>}
        </div>
        {to && (
          <Link to={to} className="shrink-0 text-sm text-gold">
            {linkLabel}
          </Link>
        )}
        {action}
      </div>
      {children}
    </section>
  );
}
