import { useEffect, useRef, useState } from "react";
import { db } from "@/lib/life/db";
import { blankPeriod, periodId } from "@/lib/life/period";
import type { PeriodKind, PeriodPlan } from "@/lib/life/types";

/** Load + debounce-save a period plan. Never writes an untouched blank page. */
export function usePeriod(kind: PeriodKind, key: string) {
  const [plan, setPlan] = useState<PeriodPlan | null>(null);
  const dirty = useRef(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let alive = true;
    dirty.current = false;
    setPlan(null);
    void db.periods.get(periodId(kind, key)).then((row) => {
      if (alive) setPlan(row ?? blankPeriod(kind, key));
    });
    return () => {
      alive = false;
    };
  }, [kind, key]);

  useEffect(() => {
    if (!plan || !dirty.current) return;
    const timer = window.setTimeout(() => {
      void db.periods.put({ ...plan, updatedAt: Date.now() }).then(() => {
        setSaved(true);
        window.setTimeout(() => setSaved(false), 1400);
      });
    }, 450);
    return () => window.clearTimeout(timer);
  }, [plan]);

  function update(patch: Partial<PeriodPlan>) {
    dirty.current = true;
    setPlan((current) => (current ? { ...current, ...patch } : current));
  }

  return { plan, update, saved };
}
