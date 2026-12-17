import { createFileRoute } from "@tanstack/react-router";
import { CollectionPage } from "@/features/collections/CollectionPage";

export const Route = createFileRoute("/books")({
  component: function Page() {
    return <CollectionPage kind="books" />;
  },
});
