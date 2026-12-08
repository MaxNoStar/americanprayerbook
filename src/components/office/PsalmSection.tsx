import { useCallback } from "react";
import { RsvpLaunch } from "@/components/rsvp/RsvpLaunch";
import { Notice } from "@/components/ui/notice";
import { VerseList } from "@/components/ui/verse-list";
import { GLORIA_PATRI } from "@/data/liturgy";
import { loadPsalms } from "@/lib/office/bible";
import { psalmRsvp } from "@/lib/office/psalm-rsvp";
import type { PsalmRef, PsalmTextId, Translation } from "@/lib/office/types";
import { useUiStore } from "@/lib/ui-store";
import { useLoaded } from "@/lib/use-loaded";

export function PsalmSection({
  psalms,
  translation,
  psalmText,
}: {
  psalms: PsalmRef[];
  translation: Translation;
  psalmText: PsalmTextId;
}) {
  const openRsvp = useUiStore((s) => s.openRsvp);
  // By what they are and not by the array, which is a new one each time the
  // office is composed: to load them again would blank the page for a moment.
  const appointed = JSON.stringify(psalms);
  const loaded = useLoaded(
    useCallback(
      () => loadPsalms(JSON.parse(appointed) as PsalmRef[], translation, psalmText),
      [appointed, translation, psalmText],
    ),
  );
  const groups = loaded.state === "ready" ? loaded.value : [];

  return (
    <section className="my-8" id="psalms">
      <h3 className="mb-3 font-display text-lg">The Psalms</h3>
      {/* Each psalm has its own reader, which reads the psalm's verses only:
          the Gloria Patri after it is said from the page. */}
      {groups.map((g) => (
        <div key={g.heading} className="my-6">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            <h4 className="col-start-2 text-center font-display text-base">{g.heading}</h4>
            <RsvpLaunch
              className="justify-self-end"
              label={`Read ${g.heading} one word at a time`}
              disabled={!g.verses.length}
              onClick={() => openRsvp(psalmRsvp(g))}
            />
          </div>
          {g.latin ? <p className="mb-3 text-center text-sm italic text-ink-soft">{g.latin}</p> : null}
          <VerseList look="psalm" verses={g.verses} />
          {g.verses.length ? null : <Notice>This Psalm could not be found in this translation.</Notice>}
          <p className="mt-3 italic text-ink-soft">{GLORIA_PATRI}</p>
        </div>
      ))}
      {loaded.state === "failed" ? (
        <Notice failed>The Psalms could not be loaded. They may not be saved for offline use yet.</Notice>
      ) : null}
    </section>
  );
}
