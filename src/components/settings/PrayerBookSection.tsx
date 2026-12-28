import { Check as CheckIcon } from "lucide-react";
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
import { Check, Explain, Row, Section } from "./controls";

const PRAYER_BOOKS: readonly SegmentedOption<PrayerBookId>[] = [
  { id: "1928", label: "1928 American" },
  { id: "1662", label: "1662 Classic" },
];

const PSALM_CYCLES: readonly SegmentedOption<PsalterId>[] = [
  { id: "30day", label: "30-day" },
  { id: "1928", label: "Lectionary" },
];

const TABLES_1662: readonly SegmentedOption<"1662" | "1871">[] = [
  { id: "1662", label: "1662" },
  { id: "1871", label: "1871" },
];

const STATE_PRAYERS: readonly SegmentedOption<StatePrayersId>[] = [
  { id: "us", label: "US Civil" },
  { id: "royal", label: "Royal (1662)" },
];

/** The Prayer Book rite, its book-specific choices, lay-reader mode, and strict rubric action. */
export function PrayerBookSection() {
  const settings = useOfficeStore(useShallow(selectSettings));
  const patch = useOfficeStore((s) => s.patch);
  const is1662 = settings.prayerBook === "1662";
  const lectionary1662: "1662" | "1871" = settings.lectionary === "1871" ? "1871" : "1662";
  const strict = is1662
    ? matchesRubric1662(settings, lectionary1662)
    : matchesRubric1928(settings, settings.psalter);

  return (
    <Section title="Prayer Book" first>
      <Row
        label="Prayer Book"
        hint="Choose the 1928 American or classic 1662 Book of Common Prayer. Switching pairs the matching lesson and proper tables while keeping your personal preferences."
      >
        <Segmented
          look="panel"
          ariaLabel="Prayer Book"
          value={settings.prayerBook}
          options={PRAYER_BOOKS}
          onChange={(book) => patch(prayerBookPatch(book))}
        />
      </Row>

      {is1662 ? (
        <>
          <Row
            label="Table of lessons"
            hint="Follow the original 1662 civil-year Table of Lessons or the 1871 Revised Tables."
          >
            <Segmented
              look="panel"
              ariaLabel="Table of lessons"
              value={settings.lectionary === "1928" ? null : settings.lectionary}
              options={TABLES_1662}
              onChange={(lectionary) => patch({ lectionary })}
            />
            {settings.lectionary === "1928" ? (
              <p className="font-ui text-xs leading-snug text-rubric">
                Currently using the American lectionary (custom).
              </p>
            ) : null}
          </Row>
          <Row
            label="State prayers"
            hint="Choose prayers for US civil authorities (the President and all in civil authority, “O Lord, save the State”) or the historic 1662 prayers (the Sovereign and Royal Family, “O Lord, save the King”)."
          >
            <Segmented
              look="panel"
              ariaLabel="State prayers"
              value={settings.statePrayers}
              options={STATE_PRAYERS}
              onChange={(statePrayers) => patch({ statePrayers })}
            />
          </Row>
        </>
      ) : (
        <>
          <Row
            label="Psalm cycle"
            hint="Read through the Psalter on the traditional 30-day cycle, or follow the psalms appointed in the American lectionary."
          >
            <Segmented
              look="panel"
              ariaLabel="Psalm cycle"
              value={settings.psalter}
              options={PSALM_CYCLES}
              onChange={(psalter) => patch({ psalter })}
            />
          </Row>
          <div className="py-1.5">
            <Check name="extraPrayers">Full exhortation before the Confession</Check>
            <Explain>
              Uncheck to use the shorter invitation (“Let us humbly confess our sins…”).
            </Explain>
          </div>
        </>
      )}

      <div className="py-1.5">
        <Check name="layReader">Said by a lay reader</Check>
        <Explain>
          Replaces the Absolution with the collect for pardon, and “The Lord be with you” with “O
          Lord, hear our prayer.”
        </Explain>
      </div>

      <div className="pt-3">
        {strict ? (
          <p className="flex min-h-11 items-center gap-2 rounded-[var(--radius-md)] border border-rubric/30 bg-rubric/10 px-3.5 font-ui text-sm text-rubric">
            <CheckIcon className="size-4 shrink-0" aria-hidden />
            {is1662 ? "Following strict 1662 rubrics" : "Following strict 1928 rubrics"}
          </p>
        ) : (
          <>
            <button
              type="button"
              onClick={() =>
                patch(
                  is1662 ? rubric1662Preset(lectionary1662) : rubric1928Preset(settings.psalter),
                )
              }
              className="min-h-11 w-full rounded-[var(--radius-md)] border border-rule bg-paper-deep/70 px-3.5 font-ui text-sm text-ink transition-colors duration-150 hover:bg-paper-deep md:border-rule/50 md:bg-paper-deep/50 md:hover:border-rule/75 md:hover:bg-paper-deep/80"
            >
              {is1662 ? "Use strict 1662 rubrics" : "Use strict 1928 rubrics"}
            </button>
            <p className="mt-1.5 text-xs leading-snug text-muted">
              {is1662
                ? "Uses the 1662 tables and Coverdale Psalter and turns off all optional additions."
                : "Uses the 1928 tables and Coverdale Psalter and turns off all optional additions."}
            </p>
          </>
        )}
      </div>
    </Section>
  );
}
