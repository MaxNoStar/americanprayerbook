import { useShallow } from "zustand/react/shallow";
import { Segmented, type SegmentedOption } from "@/components/ui/segmented";
import {
  matchesRubric1662,
  matchesRubric1928,
  prayerBookPatch,
  rubric1662Preset,
  rubric1928Preset,
  selectSettings,
  useOfficeStore,
} from "@/lib/office/settings";
import type { PrayerBookId, PsalterId, StatePrayersId } from "@/lib/office/types";
import { cn } from "@/lib/utils";
import { Row } from "./controls";

const PRAYER_BOOKS: readonly SegmentedOption<PrayerBookId>[] = [
  { id: "1928", label: "1928 American" },
  { id: "1662", label: "1662 Classic" },
];

const STATE_PRAYERS: readonly SegmentedOption<StatePrayersId>[] = [
  { id: "us", label: "US Civil" },
  { id: "royal", label: "Royal (1662)" },
];

const PRESETS_1928: readonly { psalter: PsalterId; label: string }[] = [
  { psalter: "1928", label: "Lectionary psalter" },
  { psalter: "30day", label: "30-day psalter" },
];

const PRESETS_1662: readonly { lectionary: "1662" | "1871"; label: string }[] = [
  { lectionary: "1662", label: "1662 lessons" },
  { lectionary: "1871", label: "1871 lessons" },
];

/** The Prayer Book selector, 1662 state-prayer choice, and strict rubric defaults for the active book. */
export function RubricPresets() {
  const settings = useOfficeStore(useShallow(selectSettings));
  const patch = useOfficeStore((s) => s.patch);
  const is1662 = settings.prayerBook === "1662";

  return (
    <>
      <Row
        label="Prayer Book"
        hint="Choose the 1928 American Daily Office or the classic 1662 Book of Common Prayer Daily Office (with the Athanasian Creed on its appointed feasts). Switching updates the paired lesson and proper tables while keeping your personal preferences."
      >
        <Segmented
          look="panel"
          value={settings.prayerBook}
          options={PRAYER_BOOKS}
          onChange={(book) => patch(prayerBookPatch(book))}
        />
      </Row>
      {is1662 ? (
        <Row
          label="State prayers"
          hint="Choose prayers for US civil authorities (the President and Congress, “O Lord, save the State”) or the historic 1662 Restoration prayers (King Charles and the Royal Family, “O Lord, save the King”)."
        >
          <Segmented
            look="panel"
            value={settings.statePrayers}
            options={STATE_PRAYERS}
            onChange={(statePrayers) => patch({ statePrayers })}
          />
        </Row>
      ) : null}
      {is1662 ? (
        <Row
          label="1662 office defaults"
          hint="Sets your lessons, 30-day psalter, and propers to the full 1662 Prayer Book and turns off optional extras (the devotional kalendar, hymns, Marian anthems, and the Reading). Your Bible, state prayers, Litany, rubrics, lay reader setting, and prayer lists stay as you left them."
        >
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="1662 office defaults">
            {PRESETS_1662.map(({ lectionary, label }) => {
              const active = matchesRubric1662(settings, lectionary);
              return (
                <button
                  key={lectionary}
                  type="button"
                  aria-pressed={active}
                  onClick={() => patch(rubric1662Preset(lectionary))}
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
      ) : (
        <Row
          label="1928 office defaults"
          hint="Sets your lessons, psalms, and propers to the full 1928 Prayer Book and turns off optional extras (the devotional kalendar, hymns, Marian anthems, and the Reading). Your Bible, Creed, Litany, exhortation, rubrics, lay reader setting, and prayer lists stay as you left them."
        >
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="1928 office defaults">
            {PRESETS_1928.map(({ psalter, label }) => {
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
      )}
    </>
  );
}
