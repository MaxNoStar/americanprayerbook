import { Segmented } from "@/components/ui/segmented";
import { useSetting } from "@/lib/office/use-setting";
import { Check, Choice, Row } from "./controls";

/** What is read: the Bible, the tables of lessons and psalms, and whose days are kept. */
export function LessonSettings() {
  return (
    <>
      <Row label="Bible" hint="Both public-domain translations include the Apocrypha.">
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
        hint="Cranmer’s original 1662 table (civil year), the 1871 revised tables printed in later 1662 books, or the American Christian-year lectionary — the 1945 revision, as carried in 1928 Prayer Books printed from that year on."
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
        hint="Which Psalms are appointed: the thirty-day cycle, or the same American lectionary tables used for the lessons."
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
        hint="The Coverdale Psalter printed in the 1928 Prayer Book, or the Psalms from the Bible you have selected."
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
        hint="Proper lessons and psalms for red-letter days, from either tradition."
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
        Saints of the East, the West, and the old English black-letter days, with Cranmer, Luther,
        Calvin, and the English martyrs. A red-letter day keeps its own collect. The common collect
        is said after it, and names everyone the day remembers.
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
  return (
    <div className="my-4 rounded-[var(--radius-lg)] border border-rule bg-paper-deep/70 px-4 py-4">
      <p className="font-ui text-[0.65rem] uppercase tracking-[0.16em] text-rubric">Optional</p>
      <p className="mt-1 font-display text-2xl leading-tight text-ink">A Reading</p>
      <p className="mt-2 text-sm leading-snug text-ink-soft">
        After the Creed, a passage from the Fathers, the Reformers or the English divines, as the Office
        of Readings has. On Sundays and holy days it is a homily on the Gospel of the day, read at
        Morning Prayer; on other days, a commentary on one of the Psalms appointed.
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
    </div>
  );
}
