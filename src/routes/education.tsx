import { createFileRoute } from "@tanstack/react-router";
import { EducationPage } from "@/features/education/EducationPage";

export const Route = createFileRoute("/education")({
  component: EducationPage,
});
