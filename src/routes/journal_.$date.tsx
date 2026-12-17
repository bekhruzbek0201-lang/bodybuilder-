import { createFileRoute } from "@tanstack/react-router";
import { JournalEntry } from "@/features/journal/JournalEntry";

export const Route = createFileRoute("/journal_/$date")({
  component: JournalRoute,
});

function JournalRoute() {
  const { date } = Route.useParams();
  return <JournalEntry date={date} />;
}
