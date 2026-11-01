import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArticlesView } from "@/components/articles/ArticlesView";

export const Route = createFileRoute("/confessions/$id")({ component: Confession });

function Confession() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  return (
    <ArticlesView
      pane="confessions"
      confessionId={id}
      onOpenConfession={(next) =>
        void (next
          ? navigate({ to: "/confessions/$id", params: { id: next } })
          : navigate({ to: "/confessions" }))
      }
    />
  );
}
