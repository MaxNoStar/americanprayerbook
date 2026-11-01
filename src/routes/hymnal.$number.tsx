import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { HymnalView } from "@/components/hymnal/HymnalView";
import { todayIso } from "@/lib/office/today";
import { parseIsoDate } from "@/lib/utils";

export const Route = createFileRoute("/hymnal/$number")({ component: Hymn });

function Hymn() {
  const { number } = Route.useParams();
  const navigate = useNavigate();
  return (
    <HymnalView
      date={parseIsoDate(todayIso())}
      openNumber={number}
      onOpen={(n) =>
        void (n
          ? navigate({ to: "/hymnal/$number", params: { number: n } })
          : navigate({ to: "/hymnal" }))
      }
    />
  );
}
