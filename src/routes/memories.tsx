import { createFileRoute } from "@tanstack/react-router";
import { MemoriesPage } from "@/features/memories/MemoriesPage";

export const Route = createFileRoute("/memories")({
  component: MemoriesPage,
});
