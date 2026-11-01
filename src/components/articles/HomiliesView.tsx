import { useEffect, useMemo, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RsvpLaunch } from "@/components/rsvp/RsvpLaunch";
import { RsvpReader } from "@/components/rsvp/RsvpReader";
import { HOMILIES_PREFACE, HOMILY_BOOKS, type Homily, type HomilyMeta } from "@/data/homilies";
import { homilyToVerses, loadHomily, loadHomilyCatalog, partParagraphs, partTitle, roman } from "@/lib/office/homilies";
import { registerOffline } from "@/lib/office/offline";
import type { LoadedVerse } from "@/lib/office/bible";
import { useOfficeStore } from "@/lib/office/settings";
import { cn } from "@/lib/utils";

type RsvpTarget = {
  title: string;
  subtitle: string;
  verses: LoadedVerse[];
};

export function HomiliesView({ fontClass }: { fontClass: string }) {
  const homilyId = useOfficeStore((s) => s.homilyId);
  const setHomilyId = useOfficeStore((s) => s.setHomilyId);
  const [catalog, setCatalog] = useState<HomilyMeta[] | null>(null);
  const [homily, setHomily] = useState<Homily | null>(null);
  const [rsvp, setRsvp] = useState<RsvpTarget | null>(null);

  useEffect(() => {
    registerOffline();
    let live = true;
    loadHomilyCatalog().then((list) => {
      if (live) setCatalog(list);
    });
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    if (!homilyId) {
      setHomily(null);
      return;
    }
    let live = true;
    setHomily(null);
    loadHomily(homilyId).then((h) => {
      if (live) setHomily(h);
    });
    return () => {
      live = false;
    };
  }, [homilyId]);

  if (homilyId) {
    return (
      <>
        <HomilyReader
          fontClass={fontClass}
          homily={homily}
          onBack={() => setHomilyId("")}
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
        Certain Sermons appointed to be read
      </p>
      <p className="rubric text-center mb-10">{HOMILIES_PREFACE}</p>

      {catalog === null ? (
        <p className="text-muted text-center font-ui text-sm">Loading the Homilies…</p>
      ) : (
        HOMILY_BOOKS.map((book) => {
          const items = catalog.filter((h) => h.book === book.book);
          return (
            <section key={book.book} className="mb-12">
              <p className="font-ui text-xs tracking-[0.14em] uppercase text-rubric mb-1">{book.kicker}</p>
              <h2 className="font-display text-2xl text-balance mb-2">{book.title}</h2>
              <p className="rubric mb-5">{book.blurb}</p>
              <div className="space-y-1">
                {items.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => setHomilyId(h.id)}
                    className="w-full text-left min-h-11 px-3 py-2 rounded-[var(--radius-md)] hover:bg-paper-deep"
                  >
                    <span className="font-ui text-xs tracking-[0.14em] uppercase text-rubric mr-2">
                      {roman(h.n)}
                    </span>
                    <span className="font-display text-lg leading-snug">{h.title}</span>
                    <span className="block font-ui text-xs text-muted mt-0.5">
                      {h.parts === 1 ? "One part" : `${h.parts} parts`}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          );
        })
      )}
    </main>
  );
}

function HomilyReader({
  fontClass,
  homily,
  onBack,
  onRsvp,
}: {
  fontClass: string;
  homily: Homily | null;
  onBack: () => void;
  onRsvp: (target: RsvpTarget) => void;
}) {
  if (!homily) {
    return (
      <main className={cn("office-prose mx-auto max-w-2xl px-5 py-8 pb-32", fontClass)}>
        <div className="flex items-center gap-2 mb-6">
          <Button variant="ghost" className="min-h-11 px-2" onClick={onBack} aria-label="Back to the Homilies">
            <ChevronLeft className="size-5" />
            Homilies
          </Button>
        </div>
        <p className="text-muted text-center font-ui text-sm">Loading this homily…</p>
      </main>
    );
  }

  const bookLabel = homily.book === 1 ? "The First Book" : "The Second Book";
  const manyParts = homily.parts.length > 1;

  return (
    <main className={cn("office-prose mx-auto max-w-2xl px-5 py-8 pb-32", fontClass)}>
      <div className="flex items-center gap-2 mb-6">
        <Button variant="ghost" className="min-h-11 px-2" onClick={onBack} aria-label="Back to the Homilies">
          <ChevronLeft className="size-5" />
          Homilies
        </Button>
      </div>
      <p className="text-center font-ui text-xs tracking-widest uppercase text-rubric mb-2">
        {bookLabel} · Homily {roman(homily.n)}
      </p>
      <h2 className="font-display text-center text-3xl tracking-tight text-balance mb-6">{homily.title}</h2>

      {manyParts ? (
        <nav className="sticky top-[7.5rem] z-20 -mx-5 px-5 py-2 mb-8 bg-paper/90 backdrop-blur-sm border-b border-rule/60 overflow-x-auto" aria-label="Parts">
          <div className="flex gap-1 min-w-min">
            {homily.parts.map((part) => (
              <a
                key={part.n}
                href={`#homily-part-${part.n}`}
                className="min-h-11 min-w-11 shrink-0 rounded-[var(--radius-sm)] font-ui text-xs flex items-center justify-center text-ink-soft hover:bg-paper-deep"
              >
                {roman(part.n)}
              </a>
            ))}
          </div>
        </nav>
      ) : null}

      {homily.parts.map((part) => (
        <HomilyPartBlock
          key={part.n}
          homily={homily}
          partN={part.n}
          showHead={manyParts}
          onRsvp={onRsvp}
        />
      ))}
    </main>
  );
}

function HomilyPartBlock({
  homily,
  partN,
  showHead,
  onRsvp,
}: {
  homily: Homily;
  partN: number;
  showHead: boolean;
  onRsvp: (target: RsvpTarget) => void;
}) {
  const part = homily.parts.find((p) => p.n === partN);
  const verses = useMemo(() => homilyToVerses(homily, partN), [homily, partN]);
  if (!part) return null;
  const paras = partParagraphs(part);
  const heading = partTitle(part);

  return (
    <section id={`homily-part-${part.n}`} className="mb-12 scroll-mt-40">
      <div className="mb-4">
        {showHead ? (
          <>
            <p className="font-ui text-xs tracking-[0.14em] uppercase text-rubric mb-1">
              Part {roman(part.n)}
            </p>
            <h3 className="font-display text-xl text-balance mb-3">{heading}</h3>
          </>
        ) : null}
        <RsvpLaunch
          className="w-full"
          disabled={!verses.length}
          onClick={() => onRsvp({
            title: homily.title,
            subtitle: showHead ? heading : homily.title,
            verses,
          })}
        />
      </div>
      {paras.map((p, i) => (
        <p key={i} className={cn("mb-4", i === 0 ? "drop" : "")}>
          {p}
        </p>
      ))}
    </section>
  );
}
