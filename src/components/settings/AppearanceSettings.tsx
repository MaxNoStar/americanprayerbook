import { Segmented } from "@/components/ui/segmented";
import { useSetting } from "@/lib/office/use-setting";
import { Choice, Row } from "./controls";

/** How the page looks, and the reader. */
export function AppearanceSettings() {
  const [wpm, setWpm] = useSetting("rsvpWpm");
  return (
    <>
      <Row
        label="Appearance"
        hint="Auto follows your device. The office is often said before dawn and after dark."
      >
        <Choice
          name="theme"
          options={[
            { id: "auto", label: "Auto" },
            { id: "light", label: "Light" },
            { id: "dark", label: "Dark" },
          ]}
        />
      </Row>
      <Row
        label="RSVP reading"
        hint="One word at a time, for a Bible chapter, a daily lesson, or a homily part. Speed is words a minute."
      >
        <Segmented
          look="panel"
          value={String(wpm)}
          onChange={(v) => setWpm(Number(v))}
          options={[
            { id: "200", label: "200" },
            { id: "300", label: "300" },
            { id: "400", label: "400" },
            { id: "500", label: "500" },
          ]}
        />
        <Choice
          name="rsvpTheme"
          options={[
            { id: "parchment", label: "Parchment" },
            { id: "night", label: "Night" },
            { id: "lamp", label: "Lamp" },
          ]}
        />
      </Row>
    </>
  );
}
