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
    <main className={cn("office-prose mx-auto max-w-2xl px-5 py-8 pb-32 print:py-0 print:pb-0", fontClass)}>
      <div className="flex items-center gap-2 mb-6 print:hidden">
        <Button variant="ghost" className="min-h-11 px-2" onClick={onBack} aria-label={back.name}>
          <ChevronLeft className="size-5" />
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
            {source ? <p className="rubric text-center mb-8">{source(doc)}</p> : null}
          </div>
          {doc.parts.length > 1 ? <PartLinks doc={doc} partId={partId} /> : null}
          {doc.parts.map((part) => (
            <Part key={part.n} doc={doc} part={part} partId={partId} keepLines={keepLines} />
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
      className="sticky top-[var(--page-header-h,7.5rem)] z-20 -mx-5 px-5 py-2 mb-8 bg-paper/90 backdrop-blur-sm border-b border-rule/60 overflow-x-auto print:hidden"
      aria-label="Parts"
    >
      <div className="flex gap-1 min-w-min">
        {doc.parts.map((part) => (
          <a
            key={part.n}
            href={`#${partId}-${part.n}`}
            className="min-h-11 min-w-11 shrink-0 rounded-[var(--radius-sm)] font-ui text-xs flex items-center justify-center text-ink-soft hover:bg-paper-deep"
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
  partId,
  keepLines,
}: {
  doc: ReadDocument;
  part: DocumentPart;
  partId: string;
  keepLines: boolean;
}) {
  const openRsvp = useUiStore((s) => s.openRsvp);
  const verses = useMemo(() => documentToVerses(doc, part.n), [doc, part]);
  const oneOfMany = doc.parts.length > 1;

  return (
    <section
      id={`${partId}-${part.n}`}
      className="mb-12 scroll-mt-[calc(var(--page-header-h,7.5rem)+3.75rem)]"
    >
      {oneOfMany ? (
        <div className="print-keep-next">
          <p className="font-ui text-xs tracking-[0.14em] uppercase text-rubric mb-1">
            Part {partNumber(doc, part)}
          </p>
          <h3 className="font-display text-xl text-balance mb-3">{part.title}</h3>
        </div>
      ) : null}
      <div className="mb-4 print:hidden">
        <RsvpLaunch
          className="w-full"
          disabled={!verses.length}
          onClick={() =>
            openRsvp({
              title: doc.title,
              subtitle: oneOfMany ? part.title : doc.title,
              verses,
              placeLabel: (w) => `Part ${w.chapter} · ${w.verse}`,
            })
          }
        />
      </div>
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
