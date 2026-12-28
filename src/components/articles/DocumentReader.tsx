import { useMemo } from "react";
import { ChevronLeft } from "lucide-react";
import { RsvpLaunch } from "@/components/rsvp/RsvpLaunch";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { documentToVerses, roman, type DocumentPart } from "@/lib/office/homilies";
import { useUiStore } from "@/lib/ui-store";
import type { Loaded } from "@/lib/use-loaded";
import { cn } from "@/lib/utils";

type ReadDocument = { id: string; title: string; parts: DocumentPart[] };

/** More parts than this are numbered 1, 2, 3 and not I, II, III. */
const MOST_ROMAN = 12;

/** A homily or a confession: a title, and one part or many, each of which RSVP can read. */
export function DocumentReader<D extends ReadDocument>({
  fontClass,
  loaded,
  notices,
  back,
  onBack,
  kicker,
  source,
  footer,
  partId,
  keepLines = false,
}: {
  fontClass: string;
  loaded: Loaded<D | null>;
  notices: { loading: string; failed: string; missing: string };
  back: { label: string; name: string };
  onBack: () => void;
  kicker: (doc: D) => string;
  /** Where the text is from, under the title. */
  source?: (doc: D) => string;
  /** Small print after the text: whose translation, and from which edition. */
  footer?: (doc: D) => string;
  /** The parts are linked as `#<partId>-<n>`. */
  partId: string;
  /** Keep the line breaks within a paragraph. */
  keepLines?: boolean;
}) {
  const doc = loaded.state === "ready" ? loaded.value : null;
  return (
    <main
      className={cn(
        "office-prose mx-auto max-w-2xl px-5 py-8 pb-32 md:max-w-[44rem] md:px-8 md:pt-8 print:py-0 print:pb-0",
        fontClass,
      )}
    >
      <div className="flex items-center gap-2 mb-6 print:hidden">
        <Button
          variant="ghost"
          className="-ml-3 min-h-11 rounded-full px-3 transition-colors hover:bg-paper-deep/55"
          onClick={onBack}
          aria-label={back.name}
        >
          <ChevronLeft aria-hidden="true" className="size-4" />
          {back.label}
        </Button>
      </div>
      {loaded.state === "loading" ? (
        <Notice>{notices.loading}</Notice>
      ) : loaded.state === "failed" ? (
        <Notice failed>{notices.failed}</Notice>
      ) : !doc ? (
        <Notice failed>{notices.missing}</Notice>
      ) : (
        <>
          <div className="print-keep-next">
            <p className="text-center font-ui text-xs tracking-widest uppercase text-rubric mb-2">
              {kicker(doc)}
            </p>
            <h2
              className={cn(
                "font-display text-center text-3xl tracking-tight text-balance",
                source ? "mb-3" : "mb-6",
              )}
            >
              {doc.title}
            </h2>
            {source ? <p className="rubric text-center mb-6">{source(doc)}</p> : null}
          </div>
          <div aria-hidden="true" className="mx-auto mb-8 h-px w-10 bg-rule/55 print:hidden" />
          {doc.parts.length > 1 ? <PartLinks doc={doc} partId={partId} /> : null}
          {doc.parts.map((part, index) => (
            <Part
              key={part.n}
              doc={doc}
              part={part}
              index={index}
              partId={partId}
              keepLines={keepLines}
            />
          ))}
          {footer ? (
            <p className="font-ui text-xs leading-snug text-muted print-keep-prev">{footer(doc)}</p>
          ) : null}
        </>
      )}
    </main>
  );
}

function partNumber(doc: ReadDocument, part: DocumentPart): string {
  return doc.parts.length <= MOST_ROMAN ? roman(part.n) : String(part.n);
}

function PartLinks({ doc, partId }: { doc: ReadDocument; partId: string }) {
  return (
    <nav
      className="folio-scroll sticky top-[calc(var(--page-header-h,7.5rem)+0.5rem)] z-20 mx-auto mb-8 w-fit max-w-full overflow-x-auto rounded-full border border-rule/45 bg-paper/88 px-2 py-1 backdrop-blur-md shadow-[var(--shadow-border)] md:top-[calc(var(--page-header-h,6rem)+0.5rem)] md:bg-paper/82 print:hidden"
      aria-label="Parts"
    >
      <div className="flex gap-1 min-w-min">
        {doc.parts.map((part) => (
          <a
            key={part.n}
            href={`#${partId}-${part.n}`}
            className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full font-ui text-xs text-ink-soft transition-colors duration-150 hover:bg-paper-deep/65 hover:text-ink"
          >
            {partNumber(doc, part)}
          </a>
        ))}
      </div>
    </nav>
  );
}

function Part({
  doc,
  part,
  index,
  partId,
  keepLines,
}: {
  doc: ReadDocument;
  part: DocumentPart;
  index: number;
  partId: string;
  keepLines: boolean;
}) {
  const openRsvp = useUiStore((s) => s.openRsvp);
  const verses = useMemo(() => documentToVerses(doc, part.n), [doc, part]);
  const oneOfMany = doc.parts.length > 1;
  const handleOpenRsvp = () =>
    openRsvp({
      title: doc.title,
      subtitle: oneOfMany ? part.title : doc.title,
      verses,
      placeLabel: (w) => `Part ${w.chapter} · ${w.verse}`,
    });

  return (
    <section
      id={`${partId}-${part.n}`}
      className={cn(
        "mb-12 scroll-mt-[calc(var(--page-header-h,7.5rem)+4.25rem)]! md:scroll-mt-[calc(var(--page-header-h,6rem)+4.25rem)]!",
        oneOfMany && index > 0 && "hairline-t pt-8 md:pt-10 print:pt-0",
      )}
    >
      {oneOfMany ? (
        <div className="print-keep-next md:mb-4 md:flex md:items-end md:justify-between md:gap-4 print:mb-0 print:block">
          <div className="min-w-0">
            <p className="font-ui text-xs tracking-[0.14em] uppercase text-rubric mb-1">
              Part {partNumber(doc, part)}
            </p>
            <h3 className="font-display text-xl text-balance mb-3 md:mb-0 print:mb-3">
              {part.title}
            </h3>
          </div>
          <div className="mb-4 shrink-0 md:mb-0 print:hidden">
            <RsvpLaunch className="w-auto" disabled={!verses.length} onClick={handleOpenRsvp} />
          </div>
        </div>
      ) : (
        <div className="mb-6 flex justify-center print:hidden">
          <RsvpLaunch className="w-auto" disabled={!verses.length} onClick={handleOpenRsvp} />
        </div>
      )}
      {part.paragraphs.map((p, i) => (
        <p
          key={i}
          className={cn(
            "mb-4 print-prose-flow",
            keepLines && "whitespace-pre-wrap",
            i === 0 ? "drop" : "",
          )}
        >
          {p}
        </p>
      ))}
    </section>
  );
}
