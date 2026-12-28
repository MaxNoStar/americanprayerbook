import { useShallow } from "zustand/react/shallow";
import type { SegmentedOption } from "@/components/ui/segmented";
import {
  isCustomTables,
  restoreTablesPatch,
  selectSettings,
  useOfficeStore,
} from "@/lib/office/settings";
import type {
  LectionaryId,
  ProperId,
  PsalmTextId,
  PsalterId,
  Settings,
  Translation,
} from "@/lib/office/types";
import { Check, Choice, Disclosure, Row, Section } from "./controls";

const TRANSLATIONS: readonly SegmentedOption<Translation>[] = [
  { id: "kjv", label: "King James" },
  { id: "web", label: "World English" },
];

const PSALM_TEXTS: readonly SegmentedOption<PsalmTextId>[] = [
  { id: "bcp1928", label: "Coverdale Psalter" },
  { id: "bible", label: "Selected Bible" },
];

const LECTIONARIES: readonly SegmentedOption<LectionaryId>[] = [
  { id: "1928", label: "American" },
  { id: "1662", label: "1662" },
  { id: "1871", label: "1871" },
];

const PSALM_CYCLES: readonly SegmentedOption<PsalterId>[] = [
  { id: "30day", label: "30-day" },
  { id: "1928", label: "Lectionary" },
];

const PROPERS: readonly SegmentedOption<ProperId>[] = [
  { id: "1928", label: "1928 propers" },
  { id: "1662", label: "1662 propers" },
];

function tablesSummary(settings: Settings, custom: boolean): string {
  if (!custom) {
    if (settings.prayerBook === "1662") {
      return settings.lectionary === "1871"
        ? "1662 tables · 1871 lessons"
        : "1662 tables · Proper psalms on";
    }
    return settings.psalter === "1928"
      ? "1928 tables · Lectionary psalter"
      : "1928 tables · Proper psalms on";
  }

  const parts = [
    settings.lectionary === "1928" ? "American lessons" : `${settings.lectionary} lessons`,
  ];
  if (settings.prayerBook === "1662" && settings.psalter === "1928") {
    parts.push("Lectionary psalter");
  }
  parts.push(`${settings.propers} propers`);
  if ((settings.psalter === "30day" || settings.propers === "1662") && !settings.useProperPsalms) {
    parts.push("Proper psalms off");
  }
  return parts.join(" · ");
}

/** Scripture translation, Psalter text, and optional table overrides. */
export function ScriptureSettings() {
  const settings = useOfficeStore(useShallow(selectSettings));
  const patch = useOfficeStore((s) => s.patch);
  const is1662 = settings.prayerBook === "1662";
  const custom = isCustomTables(settings);
  const showProperPsalmsToggle = settings.psalter === "30day" || settings.propers === "1662";

  return (
    <Section title="Scripture & tables">
      <Row
        label="Bible"
        hint="Used in both the Daily Office and the Bible tab. Both translations are in the public domain and include the Apocrypha."
      >
        <Choice name="translation" ariaLabel="Bible" options={TRANSLATIONS} />
      </Row>

      <Row
        label="Psalm text"
        hint="Coverdale’s Prayer Book Psalter (1928 revision), or the Bible translation chosen above."
      >
        <Choice name="psalmText" ariaLabel="Psalm text" options={PSALM_TEXTS} />
      </Row>

      <Disclosure
        label="Customize tables"
        summary={tablesSummary(settings, custom)}
        badge={custom ? "Custom" : undefined}
        defaultOpen={custom}
      >
        <Row
          label="Daily lessons"
          hint="American (1945) follows the Church year; 1662 and 1871 follow the civil calendar."
          className="pt-1"
        >
          <Choice name="lectionary" ariaLabel="Daily lessons" options={LECTIONARIES} />
        </Row>

        {is1662 ? (
          <Row
            label="Psalm cycle"
            hint="The 1662 Prayer Book uses the 30-day cycle, or you can follow the American lectionary psalter."
          >
            <Choice name="psalter" ariaLabel="Psalm cycle" options={PSALM_CYCLES} />
          </Row>
        ) : null}

        <Row
          label="Sundays & holy days"
          hint="Choose whether Sundays, red-letter holy days, and feast eves take their proper lessons and psalms from the 1928 or 1662 Prayer Book."
        >
          <Choice name="propers" ariaLabel="Sundays and holy days" options={PROPERS} />
          {showProperPsalmsToggle ? (
            <Check name="useProperPsalms" className="text-ink-soft">
              Use proper psalms on Sundays and holy days
            </Check>
          ) : (
            <p className="text-xs leading-snug text-muted">
              Proper psalms are already built into the American lectionary psalter.
            </p>
          )}
        </Row>

        {custom ? (
          <div className="pt-1">
            <button
              type="button"
              onClick={() => patch(restoreTablesPatch(settings))}
              className="min-h-11 w-full rounded-[var(--radius-md)] border border-rule bg-paper px-3.5 font-ui text-sm text-ink transition-colors duration-150 hover:bg-paper-deep md:border-rule/50 md:bg-paper/75 md:hover:border-rule/75 md:hover:bg-paper-deep/65"
            >
              {is1662 ? "Restore 1662 tables" : "Restore 1928 tables"}
            </button>
          </div>
        ) : null}
      </Disclosure>
    </Section>
  );
}
