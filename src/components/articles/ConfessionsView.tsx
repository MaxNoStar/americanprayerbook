import { useCallback, useMemo, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RsvpLaunch } from "@/components/rsvp/RsvpLaunch";
import { RsvpReader } from "@/components/rsvp/RsvpReader";
import { Notice } from "@/components/ui/notice";
import { CONFESSIONS_PREFACE, type Confession } from "@/data/confessions";
import { confessionToVerses, loadConfession, loadConfessionCatalog } from "@/lib/office/confessions";
import { roman } from "@/lib/office/homilies";
import type { LoadedVerse } from "@/lib/office/bible";
import { useLoaded, type Loaded } from "@/lib/use-loaded";
import { cn } from "@/lib/utils";

type RsvpTarget = {
  title: string;
  subtitle: string;
  verses: LoadedVerse[];
};

export function ConfessionsView({
  fontClass,
  confessionId,
  onOpen,
}: {
  fontClass: string;
  confessionId: string | null;
  onOpen: (id: string | null) => void;
}) {
  const catalog = useLoaded(loadConfessionCatalog);
  const load = useCallback(() => loadConfession(confessionId ?? ""), [confessionId]);
  const doc = useLoaded(confessionId ? load : null);
  const [rsvp, setRsvp] = useState<RsvpTarget | null>(null);

  if (confessionId) {
    return (
      <>
        <ConfessionReader
          fontClass={fontClass}
          loaded={doc}
          onBack={() => onOpen(null)}
          onRsvp={setRsvp}
        />
        <RsvpReader
          open={Boolean(rsvp)}
          onClose={() => setRsvp(null)}
          title={rsvp?.title ?? ""}
          subtitle={rsvp?.subtitle}
          verses={rsvp?.verses ?? []}
          placeLabel={(w) => `Part ${w.chapter} · ${w.verse}`}
        />
      </>
    );
  }

  return (
    <main className={cn("office-prose mx-auto max-w-2xl px-5 py-10 pb-32", fontClass)}>
      <p className="text-center font-ui text-xs tracking-widest uppercase text-rubric mb-3">
        Confessions of the Reformation
      </p>
      <p className="rubric text-center mb-10">{CONFESSIONS_PREFACE}</p>

      {catalog.state === "loading" ? (
        <Notice>Loading the confessions…</Notice>
      ) : catalog.state === "failed" ? (
        <Notice failed>The confessions could not be loaded. They may not be saved for offline use yet.</Notice>
      ) : (
        <div className="space-y-1">
          {catalog.value.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onOpen(c.id)}
              className="w-full text-left min-h-11 px-3 py-2 rounded-[var(--radius-md)] hover:bg-paper-deep"
            >
              <span className="block font-ui text-xs tracking-[0.14em] uppercase text-rubric">
                {c.kicker}
              </span>
              <span className="font-display text-lg leading-snug">{c.title}</span>
              <span className="block font-ui text-xs text-muted mt-0.5">{c.blurb}</span>
            </button>
          ))}
        </div>
      )}
    </main>
  );
}

function ConfessionReader({
  fontClass,
  loaded,
  onBack,
  onRsvp,
}: {
  fontClass: string;
  loaded: Loaded<Confession | null>;
  onBack: () => void;
  onRsvp: (target: RsvpTarget) => void;
}) {
  const doc = loaded.state === "ready" ? loaded.value : null;
  if (!doc) {
    return (
      <main className={cn("office-prose mx-auto max-w-2xl px-5 py-8 pb-32", fontClass)}>
        <div className="flex items-center gap-2 mb-6">
          <Button variant="ghost" className="min-h-11 px-2" onClick={onBack} aria-label="Back to the confessions">
            <ChevronLeft className="size-5" />
            Confessions
          </Button>
        </div>
        {loaded.state === "loading" ? (
          <Notice>Loading this confession…</Notice>
        ) : loaded.state === "failed" ? (
          <Notice failed>This confession could not be loaded. It may not be saved for offline use yet.</Notice>
        ) : (
          <Notice failed>There is no such confession here.</Notice>
        )}
      </main>
    );
  }

  const manyParts = doc.parts.length > 1;
  const useRoman = doc.parts.length <= 12;

  return (
    <main className={cn("office-prose mx-auto max-w-2xl px-5 py-8 pb-32", fontClass)}>
      <div className="flex items-center gap-2 mb-6">
        <Button variant="ghost" className="min-h-11 px-2" onClick={onBack} aria-label="Back to the confessions">
          <ChevronLeft className="size-5" />
          Confessions
        </Button>
      </div>
      <p className="text-center font-ui text-xs tracking-widest uppercase text-rubric mb-2">{doc.kicker}</p>
      <h2 className="font-display text-center text-3xl tracking-tight text-balance mb-3">{doc.title}</h2>
      <p className="rubric text-center mb-8">{doc.source}</p>

      {manyParts ? (
        <nav
          className="sticky top-[7.5rem] z-20 -mx-5 px-5 py-2 mb-8 bg-paper/90 backdrop-blur-sm border-b border-rule/60 overflow-x-auto"
          aria-label="Parts"
        >
          <div className="flex gap-1 min-w-min">
            {doc.parts.map((part) => (
              <a
                key={part.n}
                href={`#confession-part-${part.n}`}
                className="min-h-11 min-w-11 shrink-0 rounded-[var(--radius-sm)] font-ui text-xs flex items-center justify-center text-ink-soft hover:bg-paper-deep"
              >
                {useRoman ? roman(part.n) : part.n}
              </a>
            ))}
          </div>
        </nav>
      ) : null}

      {doc.parts.map((part) => (
        <ConfessionPartBlock key={part.n} doc={doc} partN={part.n} showHead={manyParts} onRsvp={onRsvp} />
      ))}
    </main>
  );
}

function ConfessionPartBlock({
  doc,
  partN,
  showHead,
  onRsvp,
}: {
  doc: Confession;
  partN: number;
  showHead: boolean;
  onRsvp: (target: RsvpTarget) => void;
}) {
  const part = doc.parts.find((p) => p.n === partN);
  const verses = useMemo(() => confessionToVerses(doc, partN), [doc, partN]);
  if (!part) return null;

  return (
    <section id={`confession-part-${part.n}`} className="mb-12 scroll-mt-40">
      <div className="mb-4">
        {showHead ? (
          <>
            <p className="font-ui text-xs tracking-[0.14em] uppercase text-rubric mb-1">
              {doc.parts.length <= 12 ? `Part ${roman(part.n)}` : `Part ${part.n}`}
            </p>
            <h3 className="font-display text-xl text-balance mb-3">{part.title}</h3>
          </>
        ) : null}
        <RsvpLaunch
          className="w-full"
          disabled={!verses.length}
          onClick={() =>
            onRsvp({
              title: doc.title,
              subtitle: showHead ? part.title : doc.title,
              verses,
            })
          }
        />
      </div>
      {part.paragraphs.map((p, i) => (
        <p key={i} className={cn("mb-4 whitespace-pre-wrap", i === 0 ? "drop" : "")}>
          {p}
        </p>
      ))}
    </section>
  );
}
