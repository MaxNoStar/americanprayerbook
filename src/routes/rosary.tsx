import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { RosaryView } from "@/components/rosary/RosaryView";
import { suggestedSet } from "@/data/rosary";
import type { RosaryKind, RosarySet } from "@/lib/office/types";

const KINDS: RosaryKind[] = ["anglican", "pachomius", "trent", "five-decade"];
const SETS: RosarySet[] = ["joyful", "sorrowful", "glorious", "luminous"];

export const Route = createFileRoute("/rosary")({
  validateSearch: (search: Record<string, unknown>) => ({
    form: KINDS.includes(search.form as RosaryKind) ? (search.form as RosaryKind) : undefined,
    set: SETS.includes(search.set as RosarySet) ? (search.set as RosarySet) : undefined,
  }),
  component: Rosary,
});

function Rosary() {
  const { form, set } = Route.useSearch();
  const navigate = useNavigate();

  const kind = form ?? "anglican";
  // The mystery set follows the day of the week unless one is pinned in the URL.
  const mysterySet = set ?? suggestedSet(new Date().getDay());

  return (
    <RosaryView
      kind={kind}
      set={mysterySet}
      onKindChange={(next) => void navigate({ to: "/rosary", search: { form: next, set } })}
      onSetChange={(next) => void navigate({ to: "/rosary", search: { form, set: next } })}
    />
  );
}
