import type { SegmentedOption } from "@/components/ui/segmented";
import type { OfficeReadingId, ReadingTraditionId } from "@/lib/office/types";
import { useSetting } from "@/lib/office/use-setting";
import { Check, Choice, Explain, Row, Section } from "./controls";

const OFFICE_READINGS: readonly SegmentedOption<OfficeReadingId>[] = [
  { id: "off", label: "Off" },
  { id: "mp", label: "Morning" },
  { id: "ep", label: "Evening" },
  { id: "both", label: "Both" },
];

const READING_TRADITIONS: readonly SegmentedOption<ReadingTraditionId>[] = [
  { id: "traditional", label: "Traditional" },
  { id: "anglo-catholic", label: "Anglo-Catholic" },
];

/** Optional devotional additions beyond the strict Prayer Book rubrics. */
export function AdditionsSettings() {
  const [officeReading] = useSetting("officeReading");

  return (
    <Section title="Optional additions">
      <div className="py-1.5">
        <Check name="devotionalKalendar">Devotional kalendar</Check>
        <Explain>
          Remembers saints from across East and West, the old English black-letter days, and the
          martyrs and leaders of the English Reformation. Each day gets a collect without ever
          displacing a red-letter feast.
        </Explain>
      </div>

      <div className="py-1.5">
        <Check name="hymns">Office hymns (1916 Hymnal)</Check>
        <Explain>
          Adds a morning and evening hymn from the Hymnal of 1916, matched to the feast, saint, or
          liturgical season.
        </Explain>
      </div>

      <div className="py-1.5">
        <Check name="marianAnthems">Seasonal Marian anthem</Check>
        <Explain>
          Adds the seasonal Marian anthem (Alma Redemptoris Mater, Ave Regina caelorum, Regina
          caeli, or Salve Regina) after the third collect, omitted during the Triduum.
        </Explain>
      </div>

      <Row
        label="A Reading"
        hint="Adds a short passage from the Church Fathers, the Reformers, or the English divines after the Creed, arranged with no repeats through the year."
      >
        <Choice name="officeReading" ariaLabel="A Reading" options={OFFICE_READINGS} />
        {officeReading !== "off" ? (
          <div className="mt-2 ml-3 border-l-2 border-rule/80 pl-3.5 md:border-l md:border-rule/50">
            <p className="font-ui text-xs font-medium text-ink">Reading tradition</p>
            <p className="mt-0.5 mb-2 text-xs leading-snug text-muted">
              Traditional blends the Fathers with the Reformers (including Luther and Calvin) and
              classic Anglican divines. Anglo-Catholic pairs the Fathers with Caroline and Oxford
              divines.
            </p>
            <Choice
              name="readingTradition"
              ariaLabel="Reading tradition"
              options={READING_TRADITIONS}
            />
          </div>
        ) : null}
      </Row>
    </Section>
  );
}
