import { createFileRoute } from "@tanstack/react-router";
import { CollectionPage } from "@/features/collections/CollectionPage";

export const Route = createFileRoute("/portfolio")({
  component: function Page() {
    return <CollectionPage kind="portfolio" />;
  },
});
