import { createFileRoute } from "@tanstack/react-router";
import { ArticlesView } from "@/components/articles/ArticlesView";

export const Route = createFileRoute("/articles")({
  component: () => <ArticlesView pane="articles" />,
});
