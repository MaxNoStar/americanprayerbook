import { useSetting } from "@/lib/office/use-setting";
import { Section } from "./controls";
import { ListEditor } from "./ListEditor";

/** Personal intercessions and thanksgivings woven into the Office prayers. */
export function PrayerListsSection() {
  const [intercessions, setIntercessions] = useSetting("intercessions");
  const [thanksgivings, setThanksgivings] = useSetting("thanksgivings");

  return (
    <Section title="Prayer lists">
      <p className="mt-1 mb-4 text-xs leading-snug text-muted">
        Names and intentions you add here appear in the Prayer for all Conditions of Men and the
        General Thanksgiving in place of the bracketed words. Your lists stay in this browser alone.
      </p>
      <div className="flex flex-col gap-4">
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
      </div>
    </Section>
  );
}
