import { createFileRoute } from "@tanstack/react-router";
import { ChapterPage } from "@/features/book/ChapterPage";

export const Route = createFileRoute("/book_/$year")({
  component: ChapterRoute,
});

function ChapterRoute() {
  const { year } = Route.useParams();
  return <ChapterPage year={Number(year)} />;
}
