import { createFileRoute } from "@tanstack/react-router";
import { CollectionPage } from "@/features/collections/CollectionPage";

export const Route = createFileRoute("/projects")({
  component: function Page() {
    return <CollectionPage kind="projects" />;
  },
});
