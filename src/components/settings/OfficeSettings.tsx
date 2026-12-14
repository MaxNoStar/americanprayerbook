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
          Adds the seasonal Marian anthem (Alma Redemptoris Mater, Ave Regina caelorum, Regina
          caeli, or Salve Regina), omitted during the Triduum.
        </Explain>
        <Check name="hymns">Hymn before Benedictus and Magnificat</Check>
        <Explain>
          Adds a morning and evening hymn from the Hymnal of 1916, matched to the feast, saint, or
          liturgical season.
        </Explain>
        <Check name="layReader">Said by a lay reader</Check>
        <Explain>
          Adapts the office when no priest is present, using the lay collect in place of the
          Absolution and “O Lord, hear our prayer” in place of “The Lord be with you.”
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
      hint="A briefer daily form built from the 1928 office, combining allowances from the 1928 rubrics with a few abridgments of our own."
    >
      <Check name="compactOffice">Say the shorter office</Check>
      <Explain>
        Keeps the Sentence, opening versicles, Venite in the morning, one psalm, one lesson and
        short canticle, the Creed, the Lord’s Prayer, two suffrages, two collects, and the Grace.
        Skips the Confession and optional extras.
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
            Adds the Prayer for all Conditions of Men and the General Thanksgiving.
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
      hint="Names and intentions you add here appear in the Prayer for all Conditions of Men and the General Thanksgiving in place of the bracketed words. Your lists stay in this browser alone."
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
