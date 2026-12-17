import { createFileRoute } from "@tanstack/react-router";
import { DecisionsPage } from "@/features/compass/DecisionsPage";

export const Route = createFileRoute("/decisions")({
  component: DecisionsPage,
});
