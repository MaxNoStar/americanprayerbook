import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArticlesView } from "@/components/articles/ArticlesView";

export const Route = createFileRoute("/homilies/")({ component: Homilies });

function Homilies() {
  const navigate = useNavigate();
  return (
    <ArticlesView
      pane="homilies"
      homilyId={null}
      onOpenHomily={(id) => id && void navigate({ to: "/homilies/$id", params: { id } })}
    />
  );
}
