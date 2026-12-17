import { createFileRoute } from "@tanstack/react-router";
import { CollectionPage } from "@/features/collections/CollectionPage";

export const Route = createFileRoute("/vault")({
  component: function Page() {
    return <CollectionPage kind="vault" />;
  },
});
