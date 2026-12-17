import { createFileRoute } from "@tanstack/react-router";
import { CollectionPage } from "@/features/collections/CollectionPage";

export const Route = createFileRoute("/skills")({
  component: function Page() {
    return <CollectionPage kind="skills" />;
  },
});
