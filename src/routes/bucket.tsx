import { createFileRoute } from "@tanstack/react-router";
import { CollectionPage } from "@/features/collections/CollectionPage";

export const Route = createFileRoute("/bucket")({
  component: function Page() {
    return <CollectionPage kind="bucket" />;
  },
});
