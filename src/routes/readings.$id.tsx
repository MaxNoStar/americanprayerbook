import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArticlesView } from "@/components/articles/ArticlesView";

export const Route = createFileRoute("/readings/$id")({ component: Reading });

function Reading() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  return (
    <ArticlesView
      pane="readings"
      readingId={id}
      onOpenReading={(next) =>
        void (next ? navigate({ to: "/readings/$id", params: { id: next } }) : navigate({ to: "/readings" }))
      }
    />
  );
}
