import { createFileRoute } from "@tanstack/react-router";
import { LifePlan } from "@/features/plan/LifePlan";
import { PlanPage } from "@/features/plan/PlanPage";
import { isPeriodKeyish, PERIOD_KINDS } from "@/lib/life/period";
import type { PeriodKind } from "@/lib/life/types";

type Tab = PeriodKind | "life";

export const Route = createFileRoute("/plan")({
  validateSearch: (search: Record<string, unknown>): { tab?: Tab; key?: string } => ({
    tab:
      search.tab === "life" || PERIOD_KINDS.includes(search.tab as PeriodKind)
        ? (search.tab as Tab)
        : undefined,
    key: typeof search.key === "string" && isPeriodKeyish(search.key) ? search.key : undefined,
  }),
  component: PlanRoute,
});

function PlanRoute() {
  const { tab, key } = Route.useSearch();
  const kind = tab ?? "day";
  if (kind === "life") return <LifePlan />;
  return <PlanPage key={kind} kind={kind} periodKeyParam={key} />;
}
