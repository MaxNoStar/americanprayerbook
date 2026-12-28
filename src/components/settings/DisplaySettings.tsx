import { Segmented, type SegmentedOption } from "@/components/ui/segmented";
import { THEME_SWATCHES } from "@/lib/office/themes";
import type { RsvpTheme, Settings } from "@/lib/office/types";
import { useSetting } from "@/lib/office/use-setting";
import { cn } from "@/lib/utils";
import { Check, Choice, Explain, Row, Section } from "./controls";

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
  { id: "parchment", label: "Page" },
  { id: "night", label: "Night" },
  { id: "lamp", label: "Lamp" },
];

/** Page appearance, text size, rubrics display, and RSVP reader preferences. */
export function DisplaySettings() {
  const [theme, setTheme] = useSetting("theme");
  const [wpm, setWpm] = useSetting("rsvpWpm");

  return (
    <Section title="Display & reading">
      <Row
        label="Theme"
        hint="Auto matches your device’s light or dark setting, handy when you pray before dawn or after dark."
      >
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Theme">
          {THEME_SWATCHES.map((s) => {
            const selected = theme === s.id;
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setTheme(s.id)}
                className={cn(
                  "flex min-h-11 flex-col items-center gap-1.5 rounded-[var(--radius-md)] border p-1.5 transition-[background-color,border-color,box-shadow,transform] duration-150 active:scale-[0.98]",
                  selected
                    ? "border-transparent bg-paper ring-2 ring-rubric ring-offset-2 ring-offset-paper"
                    : "border-rule/40 bg-paper-deep/35 hover:border-rule/70 hover:bg-paper-deep/55",
                )}
              >
                {s.split ? (
                  <span
                    aria-hidden="true"
                    className="relative block h-11 w-full overflow-hidden rounded-[calc(var(--radius-md)-2px)] border font-display"
                    style={{
                      background: `linear-gradient(135deg, ${s.paper} 50%, ${s.split.paper} 50%)`,
                      borderColor: s.rule,
                    }}
                  >
                    <span className="absolute left-2 top-1.5 flex items-baseline gap-0.5 leading-none">
                      <span className="text-[0.65rem]" style={{ color: s.rubric }}>
                        ¶
                      </span>
                      <span className="text-[0.95rem] font-medium" style={{ color: s.ink }}>
                        A
                      </span>
                    </span>
                    <span className="absolute right-2 bottom-1.5 flex items-baseline gap-0.5 leading-none">
                      <span className="text-[0.95rem] font-medium" style={{ color: s.split.ink }}>
                        a
                      </span>
                      <span className="text-[0.65rem]" style={{ color: s.split.rubric }}>
                        ¶
                      </span>
                    </span>
                  </span>
                ) : (
                  <span
                    aria-hidden="true"
                    className="flex h-11 w-full flex-col items-center justify-center gap-1 overflow-hidden rounded-[calc(var(--radius-md)-2px)] border font-display"
                    style={{ backgroundColor: s.paper, borderColor: s.rule }}
                  >
                    <span className="flex items-baseline gap-0.5 leading-none">
                      <span className="text-[0.75rem]" style={{ color: s.rubric }}>
                        ¶
                      </span>
                      <span
                        className="text-[1.05rem] font-medium tracking-tight"
                        style={{ color: s.ink }}
                      >
                        Aa
                      </span>
                    </span>
                    <span
                      className="h-[1.5px] w-7 rounded-full opacity-85"
                      style={{ backgroundColor: s.rubric }}
                    />
                  </span>
                )}
                <span
                  className={cn(
                    "font-ui text-xs leading-tight",
                    selected ? "font-medium text-ink" : "text-muted",
                  )}
                >
                  {s.label}
                </span>
              </button>
            );
          })}
        </div>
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
