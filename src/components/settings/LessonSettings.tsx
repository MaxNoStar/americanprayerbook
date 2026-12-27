import { Segmented } from "@/components/ui/segmented";
import { useSetting } from "@/lib/office/use-setting";
import { Check, Choice, Row } from "./controls";

/** What is read: the Bible, the tables of lessons and psalms, and whose days are kept. */
export function LessonSettings() {
  return (
    <>
      <Row label="Bible" hint="Both translations are in the public domain and include the Apocrypha.">
        <Choice
          name="translation"
          options={[
            { id: "kjv", label: "King James" },
            { id: "web", label: "World English" },
          ]}
        />
      </Row>
      <Row
        label="Daily lessons"
        hint="Choose the American (1945) lectionary following the Church year, or the 1662 and 1871 tables following the civil calendar."
      >
        <Choice
          name="lectionary"
          options={[
            { id: "1928", label: "American" },
            { id: "1662", label: "1662" },
            { id: "1871", label: "1871" },
          ]}
        />
      </Row>
      <Row
        label="Psalm cycle"
        hint="Read through the Psalter on the traditional 30-day cycle, or follow the psalms appointed by the American lectionary."
      >
        <Choice
          name="psalter"
          options={[
            { id: "30day", label: "30-day" },
            { id: "1928", label: "Lectionary" },
          ]}
        />
      </Row>
      <Row
        label="Psalm text"
        hint="Read the psalms in the 1928 Coverdale Psalter or in the Bible translation you chose above."
      >
        <Choice
          name="psalmText"
          options={[
            { id: "bcp1928", label: "1928 Prayer Book" },
            { id: "bible", label: "Selected Bible" },
          ]}
        />
      </Row>
      <Row
        label="Sundays & holy days"
        hint="Choose whether red-letter days take their proper lessons and psalms from the 1928 or 1662 Prayer Book."
      >
        <Choice
          name="propers"
          options={[
            { id: "1928", label: "1928 propers" },
            { id: "1662", label: "1662 propers" },
          ]}
        />
        <Check name="useProperPsalms" className="text-ink-soft">
          Use proper psalms on Sundays and holy days
        </Check>
      </Row>
      <DevotionalKalendar />
      <OfficeReadingCard />
    </>
  );
}

function DevotionalKalendar() {
  const [on, set] = useSetting("devotionalKalendar");
  return (
    <div className="my-4 rounded-[var(--radius-lg)] border border-rule bg-paper-deep/70 px-4 py-4">
      <p className="font-ui text-[0.65rem] uppercase tracking-[0.16em] text-rubric">Optional</p>
      <p className="mt-1 font-display text-2xl leading-tight text-ink">Devotional kalendar</p>
      <p className="mt-2 text-sm leading-snug text-ink-soft">
        Remembers saints from across East and West, the old English black-letter days, and the
        martyrs and leaders of the English Reformation. Each day gets a collect for the saint
        without ever displacing a red-letter feast.
      </p>
      <div className="mt-3">
        <Segmented
          look="panel"
          value={on ? "on" : "off"}
          onChange={(v) => set(v === "on")}
          options={[
            { id: "off", label: "Off" },
            { id: "on", label: "On" },
          ]}
        />
      </div>
    </div>
  );
}

function OfficeReadingCard() {
  const [value, set] = useSetting("officeReading");
  const [tradition, setTradition] = useSetting("readingTradition");
  return (
    <div className="my-4 rounded-[var(--radius-lg)] border border-rule bg-paper-deep/70 px-4 py-4">
      <p className="font-ui text-[0.65rem] uppercase tracking-[0.16em] text-rubric">Optional</p>
      <p className="mt-1 font-display text-2xl leading-tight text-ink">A Reading</p>
      <p className="mt-2 text-sm leading-snug text-ink-soft">
        Adds a short passage from the Church Fathers, the Reformers, or the English divines after
        the Creed: Morning and Evening readings for Sundays and holy days, dedicated readings on
        feast eves, and weekday commentaries on the appointed Scripture lessons and psalms, arranged
        with no repeats through the year.
      </p>
      <div className="mt-3">
        <Segmented
          look="panel"
          value={value}
          onChange={set}
          options={[
            { id: "off", label: "Off" },
            { id: "mp", label: "Morning" },
            { id: "ep", label: "Evening" },
            { id: "both", label: "Both" },
          ]}
        />
      </div>
      {value !== "off" ? (
        <div className="mt-4 border-t border-rule/70 pt-3">
          <p className="font-ui text-xs uppercase tracking-[0.12em] text-muted">Reading tradition</p>
          <div className="mt-2">
            <Segmented
              look="panel"
              value={tradition}
              onChange={setTradition}
              options={[
                { id: "traditional", label: "Traditional" },
                { id: "anglo-catholic", label: "Anglo-Catholic" },
              ]}
            />
          </div>
          <p className="mt-2 text-xs leading-snug text-muted">
            Traditional blends the Fathers with the Reformers (including Luther and Calvin) and
            classic Anglican divines. Anglo-Catholic pairs the Fathers with Caroline and Oxford
            divines, using patristic and High Church commentators in place of Calvin.
          </p>
        </div>
      ) : null}
    </div>
  );
}
