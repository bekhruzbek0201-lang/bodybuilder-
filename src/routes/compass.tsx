import { createFileRoute } from "@tanstack/react-router";
import { CompassPage } from "@/features/compass/CompassPage";

export const Route = createFileRoute("/compass")({
  component: CompassPage,
});
