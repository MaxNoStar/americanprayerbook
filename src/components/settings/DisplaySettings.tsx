import { Segmented, type SegmentedOption } from "@/components/ui/segmented";
import type { RsvpTheme, Settings, ThemeId } from "@/lib/office/types";
import { useSetting } from "@/lib/office/use-setting";
import { Check, Choice, Explain, Row, Section } from "./controls";

const THEMES: readonly SegmentedOption<ThemeId>[] = [
  { id: "auto", label: "Auto" },
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
];

const FONT_SIZES: readonly SegmentedOption<Settings["fontSize"]>[] = [
  { id: "sm", label: "Small" },
  { id: "md", label: "Medium" },
  { id: "lg", label: "Large" },
];

const RSVP_SPEEDS: readonly SegmentedOption<string>[] = [
  { id: "200", label: "200" },
  { id: "300", label: "300" },
  { id: "400", label: "400" },
  { id: "500", label: "500" },
];

const RSVP_THEMES: readonly SegmentedOption<RsvpTheme>[] = [
  { id: "parchment", label: "Parchment" },
  { id: "night", label: "Night" },
  { id: "lamp", label: "Lamp" },
];

/** Page appearance, text size, rubrics display, and RSVP reader preferences. */
export function DisplaySettings() {
  const [wpm, setWpm] = useSetting("rsvpWpm");

  return (
    <Section title="Display & reading">
      <Row
        label="Theme"
        hint="Auto matches your device’s light or dark setting, handy when you pray before dawn or after dark."
      >
        <Choice name="theme" ariaLabel="Theme" options={THEMES} />
      </Row>

      <Row
        label="Text size"
        hint="Applies to the Office, Bible, Hymnal, Articles, Readings, Rosary, and Guide."
      >
        <Choice name="fontSize" ariaLabel="Text size" options={FONT_SIZES} />
      </Row>

      <div className="py-1.5">
        <Check name="showRubrics">Show rubrics</Check>
        <Explain>Shows liturgical directions in red italic type in the Office and the Rosary.</Explain>
      </div>

      <Row
        label="RSVP reading"
        hint="Shows any Bible chapter, lesson, psalm, homily, or Reading one word at a time at your chosen pace."
      >
        <div className="flex flex-col gap-1.5">
          <p className="font-ui text-xs text-muted">Speed (words per minute)</p>
          <Segmented
            look="panel"
            ariaLabel="Speed (words per minute)"
            value={String(wpm)}
            onChange={(v) => setWpm(Number(v))}
            options={RSVP_SPEEDS}
          />
        </div>
        <div className="mt-1 flex flex-col gap-1.5">
          <p className="font-ui text-xs text-muted">Reader theme</p>
          <Choice name="rsvpTheme" ariaLabel="Reader theme" options={RSVP_THEMES} />
        </div>
      </Row>
    </Section>
  );
}
