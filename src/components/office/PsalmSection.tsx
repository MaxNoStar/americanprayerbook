import { useCallback } from "react";
import { RsvpLaunch } from "@/components/rsvp/RsvpLaunch";
import { Notice } from "@/components/ui/notice";
import { VerseList } from "@/components/ui/verse-list";
import { GLORIA_PATRI } from "@/data/liturgy";
import { loadPsalms } from "@/lib/office/bible";
import { psalmNeedKey } from "@/lib/office/print-plan";
import type { PreloadedOfficeContent } from "@/lib/office/print-preload";
import { psalmRsvp } from "@/lib/office/psalm-rsvp";
import type { PsalmRef, PsalmTextId, Translation } from "@/lib/office/types";
import { useUiStore } from "@/lib/ui-store";
import { useLoaded } from "@/lib/use-loaded";

export function PsalmSection({
  psalms,
  translation,
  psalmText,
  preloaded,
  printMode = false,
}: {
  psalms: PsalmRef[];
  translation: Translation;
  psalmText: PsalmTextId;
  preloaded?: PreloadedOfficeContent;
  printMode?: boolean;
}) {
  const openRsvp = useUiStore((s) => s.openRsvp);
  // By what they are and not by the array, which is a new one each time the
  // office is composed: to load them again would blank the page for a moment.
  const appointed = JSON.stringify(psalms);
  const load = useCallback(
    () => loadPsalms(JSON.parse(appointed) as PsalmRef[], translation, psalmText),
    [appointed, translation, psalmText],
  );
  const loaded = useLoaded(preloaded ? null : load);
  const key = preloaded ? psalmNeedKey(psalms, translation, psalmText) : "";
  const groups = preloaded
    ? (preloaded.psalms.get(key) ?? [])
    : loaded.state === "ready"
      ? loaded.value
      : [];
  const failed = preloaded ? preloaded.failedPsalms.has(key) : loaded.state === "failed";

  return (
    <section className="my-8 md:my-10 print:my-8" id={printMode ? undefined : "psalms"}>
      <h3 className="mb-3 font-display text-lg print-keep-next">The Psalms</h3>
      {/* Each psalm has its own reader, which reads the psalm's verses only:
          the Gloria Patri after it is said from the page. */}
      {groups.map((g) => (
        <div key={g.heading} className="my-6 md:my-7 print:my-6">
          <div className="print-keep-next">
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 md:gap-3 print:block">
              <h4 className="col-start-2 text-center font-display text-base print:text-center">
                {g.heading}
              </h4>
              {printMode ? null : (
                <RsvpLaunch
                  className="justify-self-end"
                  label={`Read ${g.heading} one word at a time`}
                  disabled={!g.verses.length}
                  onClick={() => openRsvp(psalmRsvp(g))}
                />
              )}
            </div>
            {g.latin ? (
              <p className="mb-3 text-center text-sm italic text-ink-soft">{g.latin}</p>
            ) : null}
          </div>
          <VerseList look="psalm" verses={g.verses} />
          {g.verses.length ? null : (
            <Notice>This Psalm could not be found in this translation.</Notice>
          )}
          <p className="mt-3 italic text-ink-soft print-keep-prev">{GLORIA_PATRI}</p>
        </div>
      ))}
      {failed ? (
        <Notice failed>
          The Psalms could not be loaded. They may not be saved for offline use yet.
        </Notice>
      ) : null}
    </section>
  );
}
