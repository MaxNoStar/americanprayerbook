import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArticlesView } from "@/components/articles/ArticlesView";

export const Route = createFileRoute("/confessions/")({ component: Confessions });

function Confessions() {
  const navigate = useNavigate();
  return (
    <ArticlesView
      pane="confessions"
      confessionId={null}
      onOpenConfession={(id) => id && void navigate({ to: "/confessions/$id", params: { id } })}
    />
  );
}
