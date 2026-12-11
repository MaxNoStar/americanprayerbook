import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { RosaryView } from "@/components/rosary/RosaryView";
import {
  resolveInitialRosaryRoute,
  saveRosarySelection,
} from "@/lib/office/rosary-progress";
import type { RosaryKind, RosarySet } from "@/lib/office/types";

const KINDS: RosaryKind[] = ["anglican", "trent", "five-decade"];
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

  const { kind, set: mysterySet } = resolveInitialRosaryRoute(
    { form, set },
    new Date().getDay(),
  );

  return (
    <RosaryView
      kind={kind}
      set={mysterySet}
      onKindChange={(next) => {
        saveRosarySelection(next, set);
        void navigate({ to: "/rosary", search: { form: next, set } });
      }}
      onSetChange={(next) => {
        saveRosarySelection(kind, next);
        void navigate({ to: "/rosary", search: { form: form ?? kind, set: next } });
      }}
    />
  );
}
