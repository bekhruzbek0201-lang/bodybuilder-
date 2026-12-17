import { createFileRoute } from "@tanstack/react-router";
import { CollectionPage } from "@/features/collections/CollectionPage";

export const Route = createFileRoute("/people")({
  component: function Page() {
    return <CollectionPage kind="people" />;
  },
});
