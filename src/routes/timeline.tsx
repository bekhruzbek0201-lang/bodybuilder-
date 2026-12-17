import { createFileRoute } from "@tanstack/react-router";
import { TimelinePage } from "@/features/timeline/TimelinePage";

export const Route = createFileRoute("/timeline")({
  validateSearch: (search: Record<string, unknown>): { view?: "lessons" } => ({
    view: search.view === "lessons" ? "lessons" : undefined,
  }),
  component: function Page() {
    const { view } = Route.useSearch();
    return <TimelinePage view={view === "lessons" ? "lessons" : "timeline"} />;
  },
});
