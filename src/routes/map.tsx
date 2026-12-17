import { createFileRoute } from "@tanstack/react-router";
import { LifeMapPage } from "@/features/map/LifeMapPage";

export const Route = createFileRoute("/map")({
  component: LifeMapPage,
});
