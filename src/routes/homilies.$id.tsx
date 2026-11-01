import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArticlesView } from "@/components/articles/ArticlesView";

export const Route = createFileRoute("/homilies/$id")({ component: Homily });

function Homily() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  return (
    <ArticlesView
      pane="homilies"
      homilyId={id}
      onOpenHomily={(next) =>
        void (next
          ? navigate({ to: "/homilies/$id", params: { id: next } })
          : navigate({ to: "/homilies" }))
      }
    />
  );
}
