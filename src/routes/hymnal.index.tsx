import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { HymnalView } from "@/components/hymnal/HymnalView";
import { todayIso } from "@/lib/office/today";
import { parseIsoDate } from "@/lib/utils";

export const Route = createFileRoute("/hymnal/")({ component: Hymnal });

function Hymnal() {
  const navigate = useNavigate();
  return (
    <HymnalView
      date={parseIsoDate(todayIso())}
      openNumber={null}
      onOpen={(n) => n && void navigate({ to: "/hymnal/$number", params: { number: n } })}
    />
  );
}
