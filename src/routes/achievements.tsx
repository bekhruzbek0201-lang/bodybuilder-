import { createFileRoute } from "@tanstack/react-router";
import { CollectionPage } from "@/features/collections/CollectionPage";

export const Route = createFileRoute("/achievements")({
  component: function Page() {
    return <CollectionPage kind="achievements" />;
  },
});
