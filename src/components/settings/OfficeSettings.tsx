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
          Alma Redemptoris Mater, Ave Regina caelorum, Regina caeli or Salve Regina is said according
          to the season, each beginning at Evening Prayer on the eve of its season. None is said from
          Maundy Thursday until Evening Prayer on Easter Even.
        </Explain>
        <Check name="hymns">Hymn before Benedictus and Magnificat</Check>
        <Explain>
          The hymns are taken from the Hymnal of 1916. A red-letter day has hymns of its own. When a
          saint’s own collect is said first, the hymn is chosen for the saint, and the days of the
          Blessed Virgin and of the archangels have hymns of their own; otherwise the hymns are of the
          season, and an ordinary weekday has a morning or an evening hymn.
        </Explain>
        <Check name="layReader">Said by a lay reader</Check>
        <Explain>
          This is for saying the office where no priest is present. The Collect “Grant, we beseech
          thee, merciful Lord” is said in place of the Absolution, and “O Lord, hear our prayer” in place of “The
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
      hint="A shorter daily form drawn from the 1928 office. Passing to the opening versicles, one psalm, one lesson and canticle at Evening Prayer and ending before the closing prayers are allowed by the 1928 rubrics; omitting the fast-day Confession and one lesson at Morning Prayer are abridgments of this book."
    >
      <Check name="compactOffice">Say the shorter office</Check>
      <Explain>
        It keeps the Sentence, the opening versicles, the Venite in the morning, one psalm, one
        lesson with a short canticle, the Creed, the Lord’s Prayer, two suffrages, the Collect of
        the Day with the Collect for Grace or for Aid against Perils, and the Grace. The Reading,
        the devotional kalendar’s collect, the hymns and the Marian anthem are omitted.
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
      hint="The names and intentions are said in the Prayer for all Conditions of Men and the General Thanksgiving, in place of the words in brackets. The rest of each prayer stands as printed in 1928, and the lists are kept in this browser alone."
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
