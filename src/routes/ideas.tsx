import { createFileRoute } from "@tanstack/react-router";
import { CollectionPage } from "@/features/collections/CollectionPage";

export const Route = createFileRoute("/ideas")({
  component: function Page() {
    return <CollectionPage kind="ideas" />;
  },
});
