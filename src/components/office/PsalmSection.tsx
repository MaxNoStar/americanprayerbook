import { useCallback } from "react";
import { RsvpLaunch } from "@/components/rsvp/RsvpLaunch";
import { Notice } from "@/components/ui/notice";
import { VerseList } from "@/components/ui/verse-list";
import { GLORIA_PATRI } from "@/data/liturgy";
import { loadPsalms } from "@/lib/office/bible";
import { formatPsalmRef } from "@/lib/office/scripture";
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
  const verses = groups.flatMap((g) => g.verses);

  return (
    <section className="my-8" id="psalms">
      <div className="mb-3 flex items-end justify-between gap-3">
        <h3 className="font-display text-lg">The Psalms</h3>
        <RsvpLaunch
          disabled={!verses.length}
          onClick={() =>
            openRsvp({ title: psalms.map(formatPsalmRef).join("; "), subtitle: "The Psalms", verses })
          }
        />
      </div>
      {groups.map((g) => (
        <div key={g.heading} className="my-6">
          <h4 className="text-center font-display text-base">{g.heading}</h4>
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
