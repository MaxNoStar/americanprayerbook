import { useCallback, useMemo } from "react";
import { RsvpLaunch } from "@/components/rsvp/RsvpLaunch";
import { Notice } from "@/components/ui/notice";
import { documentToVerses } from "@/lib/office/homilies";
import type { PreloadedOfficeContent } from "@/lib/office/print-preload";
import {
  loadReading,
  readingCredit,
  readingHeading,
  type Reading,
  type ReadingWhy,
} from "@/lib/office/readings";
import { useUiStore } from "@/lib/ui-store";
import { useLoaded } from "@/lib/use-loaded";
import { cn } from "@/lib/utils";

/** The Reading after the Creed: its liturgical occasion, title, author, text, and RSVP. */
export function OfficeReading({
  id,
  why,
  connection,
  preloaded,
  printMode = false,
}: {
  id: string;
  why?: ReadingWhy;
  connection?: string;
  preloaded?: PreloadedOfficeContent;
  printMode?: boolean;
}) {
  const load = useCallback(() => loadReading(id), [id]);
  const loaded = useLoaded(preloaded ? null : load);

  if (preloaded) {
    const key = id.trim();
    if (preloaded.failedReadings.has(key)) {
      return (
        <Notice failed>
          The Reading could not be loaded. It may not be saved for offline use yet.
        </Notice>
      );
    }
    const reading = preloaded.readings.get(key);
    if (!reading) return <Notice failed>The Reading appointed for today is missing.</Notice>;
    return (
      <ReadingText reading={reading} why={why} connection={connection} printMode={printMode} />
    );
  }

  if (loaded.state === "loading") return <Notice>Loading the Reading…</Notice>;
  if (loaded.state === "failed") {
    return (
      <Notice failed>
        The Reading could not be loaded. It may not be saved for offline use yet.
      </Notice>
    );
  }
  if (!loaded.value) return <Notice failed>The Reading appointed for today is missing.</Notice>;
  return (
    <ReadingText reading={loaded.value} why={why} connection={connection} printMode={printMode} />
  );
}

function ReadingText({
  reading,
  why,
  connection,
  printMode,
}: {
  reading: Reading;
  why?: ReadingWhy;
  connection?: string;
  printMode: boolean;
}) {
  const openRsvp = useUiStore((s) => s.openRsvp);
  const verses = useMemo(() => (printMode ? [] : documentToVerses(reading)), [printMode, reading]);
  return (
    <>
      <div className={cn("print-keep-next", printMode ? "mb-3" : "print:mb-3")}>
        {connection ? (
          <p
            data-reading-why={why}
            className="-mt-1 mb-2 text-center font-ui text-xs tracking-[0.06em] text-muted text-balance"
          >
            {connection}
          </p>
        ) : null}
        <h3 className="mb-2 text-center font-display text-xl text-balance">{reading.title}</h3>
        <p className="text-center font-display text-base">{reading.author}</p>
        {reading.authorNote ? (
          <p className="text-center font-ui text-xs text-muted">{reading.authorNote}</p>
        ) : null}
        <p className="mt-1 text-center font-ui text-sm italic text-ink-soft text-balance">
          {readingHeading(reading)}
        </p>
      </div>
      {printMode ? null : (
        <div className="my-4 flex justify-center print:hidden">
          <RsvpLaunch
            disabled={!verses.length}
            onClick={() =>
              openRsvp({
                title: reading.title,
                subtitle: reading.author,
                verses,
                placeLabel: (w) => `Sentence ${w.verse}`,
              })
            }
          />
        </div>
      )}
      {printMode ? null : (
        <div
          className="mx-auto my-5 hidden h-px w-10 bg-rule/55 md:block print:hidden"
          aria-hidden="true"
        />
      )}
      {reading.parts.flatMap((part) =>
        part.paragraphs.map((text, i) => (
          <p
            key={`${part.n}-${i}`}
            className={
              part.n === 1 && i === 0 ? "drop mb-4 print-prose-flow" : "mb-4 print-prose-flow"
            }
          >
            {text}
          </p>
        )),
      )}
      {printMode ? null : (
        <div
          className="mx-auto my-5 hidden h-px w-10 bg-rule/55 md:block print:hidden"
          aria-hidden="true"
        />
      )}
      <p className="mt-4 font-ui text-xs leading-snug text-muted print-keep-prev">
        {readingCredit(reading)}
      </p>
    </>
  );
}
