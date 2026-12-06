import { useSetting } from "@/lib/office/use-setting";
import { Check, Choice, Explain, Row } from "./controls";
import { ListEditor } from "./ListEditor";

/** What the office says, and how much of it. */
export function OfficeSettings() {
  return (
    <>
      <ShorterOffice />
      <Row label="Office text">
        <Check name="showRubrics">Show rubrics</Check>
        <Check name="extraPrayers">Full exhortation before the Confession</Check>
        <Check name="marianAnthems">Marian anthem after the third collect</Check>
        <Explain>
          Alma Redemptoris Mater, Ave Regina caelorum, Regina caeli, or Salve Regina, according to
          the season, each beginning at Evening Prayer on the eve of its season. None is said from
          Maundy Thursday until Evening Prayer on Easter Even.
        </Explain>
        <Check name="hymns">Hymn before Benedictus and Magnificat</Check>
        <Explain>
          From The Hymnal of 1916. A red-letter day has hymns of its own, as do the days of the
          Blessed Virgin and of the archangels. A memorial keeps the hymns of the season, and an
          ordinary weekday has a morning or an evening hymn.
        </Explain>
        <Check name="layReader">Said by a lay reader</Check>
        <Explain>
          For saying the office without a priest. The Collect “Grant, we beseech thee, merciful
          Lord” is said in place of the Absolution, and “O Lord, hear our prayer” in place of “The
          Lord be with you.”
        </Explain>
        <Choice
          name="fontSize"
          options={[
            { id: "sm", label: "Small" },
            { id: "md", label: "Medium" },
            { id: "lg", label: "Large" },
          ]}
        />
      </Row>
      <PrayerLists />
    </>
  );
}

function ShorterOffice() {
  const [compact] = useSetting("compactOffice");
  return (
    <Row
      label="Shorter office"
      hint="Morning and Evening Prayer shortened as the 1928 rubrics allow, with nothing added."
    >
      <Check name="compactOffice">Say the shorter office</Check>
      <Explain>
        The Sentence, the Lord’s Prayer, the Venite in the morning, one psalm, both lessons with a
        canticle (and a second canticle in the evening), the Creed, two suffrages, the Collect of the
        Day, and the Grace. On a fast-day morning the Confession is kept.
      </Explain>
      {compact ? (
        <>
          <p className="pl-7 text-xs text-muted">Before the Grace</p>
          <Choice
            name="compactClose"
            options={[
              { id: "grace", label: "Nothing" },
              { id: "reflect", label: "Reflection" },
              { id: "prayers", label: "Reflection & prayers" },
            ]}
          />
          <Explain>
            The prayers are the Prayer for all Conditions of Men and the General Thanksgiving.
          </Explain>
        </>
      ) : null}
    </Row>
  );
}

function PrayerLists() {
  const [intercessions, setIntercessions] = useSetting("intercessions");
  const [thanksgivings, setThanksgivings] = useSetting("thanksgivings");
  return (
    <Row
      label="Prayer lists"
      hint="Said in the Prayer for all Conditions of Men and the General Thanksgiving, in place of the words in brackets. The rest of each prayer stays as printed in 1928. The lists stay in this browser."
    >
      <ListEditor
        label="Those for whom prayers are desired"
        placeholder="A name or an intention"
        items={intercessions}
        onChange={setIntercessions}
      />
      <ListEditor
        label="Thanksgivings"
        placeholder="A mercy to give thanks for"
        items={thanksgivings}
        onChange={setThanksgivings}
      />
    </Row>
  );
}
