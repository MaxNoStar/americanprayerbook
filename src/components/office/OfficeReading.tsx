import { useCallback, useMemo } from "react";
import { RsvpLaunch } from "@/components/rsvp/RsvpLaunch";
import { Notice } from "@/components/ui/notice";
import { documentToVerses } from "@/lib/office/homilies";
import {
  loadReading,
  readingCredit,
  readingHeading,
  type Reading,
  type ReadingWhy,
} from "@/lib/office/readings";
import { useUiStore } from "@/lib/ui-store";
import { useLoaded } from "@/lib/use-loaded";

/** The Reading after the Creed: its liturgical occasion, title, author, text, and RSVP. */
export function OfficeReading({
  id,
  why,
  connection,
}: {
  id: string;
  why?: ReadingWhy;
  connection?: string;
}) {
  const load = useCallback(() => loadReading(id), [id]);
  const loaded = useLoaded(load);

  if (loaded.state === "loading") return <Notice>Loading the Reading…</Notice>;
  if (loaded.state === "failed") {
    return <Notice failed>The Reading could not be loaded. It may not be saved for offline use yet.</Notice>;
  }
  if (!loaded.value) return <Notice failed>The Reading appointed for today is missing.</Notice>;
  return <ReadingText reading={loaded.value} why={why} connection={connection} />;
}

function ReadingText({
  reading,
  why,
  connection,
}: {
  reading: Reading;
  why?: ReadingWhy;
  connection?: string;
}) {
  const openRsvp = useUiStore((s) => s.openRsvp);
  const verses = useMemo(() => documentToVerses(reading), [reading]);
  return (
    <>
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
      {reading.authorNote ? <p className="text-center font-ui text-xs text-muted">{reading.authorNote}</p> : null}
      <p className="mt-1 text-center font-ui text-sm italic text-ink-soft text-balance">
        {readingHeading(reading)}
      </p>
      <div className="my-4 flex justify-center">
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
      {reading.parts.flatMap((part) =>
        part.paragraphs.map((text, i) => (
          <p key={`${part.n}-${i}`} className={part.n === 1 && i === 0 ? "drop mb-4" : "mb-4"}>
            {text}
          </p>
        )),
      )}
      <p className="mt-4 font-ui text-xs leading-snug text-muted">
        {readingCredit(reading)} Text from {host(reading.sourceUrl)}.
      </p>
    </>
  );
}

function host(url: string): string {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return url;
  }
}
