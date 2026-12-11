import { Segmented } from "@/components/ui/segmented";
import { useSetting } from "@/lib/office/use-setting";
import { Check, Choice, Row } from "./controls";

/** What is read: the Bible, the tables of lessons and psalms, and whose days are kept. */
export function LessonSettings() {
  return (
    <>
      <Row label="Bible" hint="Both translations are in the public domain, and both include the Apocrypha.">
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
        hint="The American lectionary follows the Christian year, in the revision of 1945 carried in 1928 Prayer Books printed from that year on. Cranmer’s original table of 1662 follows the civil year, as do the revised tables of 1871 printed in later 1662 books."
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
        hint="The psalms may be appointed by the thirty-day cycle, or by the same American lectionary tables that appoint the lessons."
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
        hint="The psalms may be read in the Coverdale Psalter printed in the 1928 Prayer Book, or in the Bible chosen above."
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
        hint="The proper lessons and psalms for red-letter days may be taken from either book."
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
        The saints of the East and the West and the old English black-letter days are remembered,
        with Cranmer, Luther, Calvin and the English martyrs. Where an older book has left a collect
        for the saint, it is said, on an ordinary weekday in the place of the Collect of the Day;
        otherwise the common collect is said after the Collect of the Day, naming everyone the day
        remembers. A red-letter day keeps its own collect, and the saint’s follows it.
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
        A passage from the Fathers, the Reformers or the English divines is read after the Creed, as in
        the Office of Readings. On Sundays and holy days it is a homily on the Gospel of the day, read
        at Morning Prayer, and on other days a commentary on one of the psalms appointed.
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
            Traditional keeps the Fathers with the Reformers and the classic High Church divines on
            Sundays and holy days, and keeps Calvin among the weekday psalm commentaries.
            Anglo-Catholic keeps the Fathers with the Caroline and Oxford divines on Sundays and
            holy days, and replaces Calvin’s weekday psalm commentaries with the Fathers and High
            Church divines while sharing the rest.
          </p>
        </div>
      ) : null}
    </div>
  );
}
