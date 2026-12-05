import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArticlesView } from "@/components/articles/ArticlesView";

export const Route = createFileRoute("/readings/")({ component: Readings });

function Readings() {
  const navigate = useNavigate();
  return (
    <ArticlesView
      pane="readings"
      readingId={null}
      onOpenReading={(id) => id && void navigate({ to: "/readings/$id", params: { id } })}
    />
  );
}
