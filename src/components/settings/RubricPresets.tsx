import { useShallow } from "zustand/react/shallow";
import {
  matchesRubric1928,
  rubric1928Preset,
  selectSettings,
  useOfficeStore,
} from "@/lib/office/settings";
import type { PsalterId } from "@/lib/office/types";
import { cn } from "@/lib/utils";
import { Row } from "./controls";

const PRESETS: readonly { psalter: PsalterId; label: string }[] = [
  { psalter: "1928", label: "Lectionary psalter" },
  { psalter: "30day", label: "30-day psalter" },
];

/** The 1928 office defaults: two buttons that set Morning and Evening Prayer as the 1928 rubrics order them. */
export function RubricPresets() {
  const settings = useOfficeStore(useShallow(selectSettings));
  const patch = useOfficeStore((s) => s.patch);

  return (
    <Row
      label="1928 office defaults"
      hint="Sets your lessons, psalms, and propers to the full 1928 Prayer Book and turns off optional extras (the devotional kalendar, hymns, Marian anthems, and the Reading). Your Bible, Creed, Litany, exhortation, rubrics, lay reader setting, and prayer lists stay as you left them."
    >
      <div className="grid grid-cols-2 gap-2">
        {PRESETS.map(({ psalter, label }) => {
          const active = matchesRubric1928(settings, psalter);
          return (
            <button
              key={psalter}
              type="button"
              aria-pressed={active}
              onClick={() => patch(rubric1928Preset(psalter))}
              className={cn(
                "min-h-11 rounded-[var(--radius-md)] border px-3 py-2 font-ui text-sm transition-colors duration-150",
                active
                  ? "border-rubric/60 bg-paper text-ink shadow-[var(--shadow-border)]"
                  : "border-rule bg-paper-deep text-ink-soft hover:text-ink",
              )}
            >
              {label}
            </button>
          );
        })}
      </div>
    </Row>
  );
}
