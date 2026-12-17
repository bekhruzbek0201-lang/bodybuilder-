import { createFileRoute } from "@tanstack/react-router";
import { PlanPage } from "@/features/plan/PlanPage";
import type { PeriodKind } from "@/lib/life/types";

const KINDS: PeriodKind[] = ["day", "week", "month", "year"];

export const Route = createFileRoute("/plan")({
  validateSearch: (search: Record<string, unknown>): { tab?: PeriodKind; key?: string } => ({
    tab: KINDS.includes(search.tab as PeriodKind) ? (search.tab as PeriodKind) : undefined,
    key: typeof search.key === "string" && /^\d{4}(-\d{2}){0,2}$/.test(search.key) ? search.key : undefined,
  }),
  component: PlanRoute,
});

function PlanRoute() {
  const { tab, key } = Route.useSearch();
  const kind = tab ?? "day";
  return <PlanPage key={kind} kind={kind} periodKeyParam={key} />;
}
