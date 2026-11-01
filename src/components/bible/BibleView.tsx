import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SettingsPanel } from "@/components/office/SettingsPanel";
import { RsvpLaunch } from "@/components/rsvp/RsvpLaunch";
import { RsvpReader } from "@/components/rsvp/RsvpReader";
import { DailyLessonToolbar, DailyLessonsView } from "@/components/bible/DailyLessonsView";
import {
  adjacentChapter,
  groupBooks,
  loadChapter,
  loadManifest,
  resolvePlace,
  type BibleBookMeta,
  type LoadedVerse,
} from "@/lib/office/bible";
import { longDate } from "@/lib/office/calendar";
import { useOfficeStore } from "@/lib/office/settings";
import { useFontSizeClass } from "@/lib/office/use-font-size";
import type { BiblePane, Translation } from "@/lib/office/types";
import { cn } from "@/lib/utils";

const TESTAMENT_LABEL = {
  ot: "Old Testament",
  apocrypha: "Apocrypha",
  nt: "New Testament",
} as const;

const TRANSLATION_LABEL: Record<Translation, string> = {
  kjv: "King James Version",
  web: "World English Bible",
};

export function BibleView({
  pane,
  bookId,
  chapter,
  lessonsDate,
  onDateChange,
  onPlaceChange,
  onPaneChange,
}: {
  pane: BiblePane;
  bookId: string;
  chapter: number;
  lessonsDate: Date;
  onDateChange: (iso: string) => void;
  onPlaceChange: (bookId: string, chapter: number) => void;
  onPaneChange: (pane: BiblePane) => void;
}) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(true);
  const [books, setBooks] = useState<BibleBookMeta[] | null>(null);
  const [verses, setVerses] = useState<LoadedVerse[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [rsvpOpen, setRsvpOpen] = useState(false);

  const translation = useOfficeStore((s) => s.translation);
  const lectionary = useOfficeStore((s) => s.lectionary);
  const patch = useOfficeStore((s) => s.patch);
  const place = useMemo(
    () => resolvePlace(books ?? [], bookId, chapter),
    [books, bookId, chapter],
  );
  const groups = useMemo(() => groupBooks(books ?? []), [books]);
  const prev = books ? adjacentChapter(books, place.book.id, place.chapter, -1) : null;
  const next = books ? adjacentChapter(books, place.book.id, place.chapter, 1) : null;


  useEffect(() => {
    let live = true;
    setLoadError(null);
    loadManifest(translation)
      .then((list) => {
        if (!live) return;
        if (!list.length) {
          setLoadError("This translation could not be loaded. It may not be saved for offline use yet.");
          return;
        }
        setBooks(list);
        const resolved = resolvePlace(list, bookId, chapter);
        if (resolved.book.id !== bookId || resolved.chapter !== chapter) {
          onPlaceChange(resolved.book.id, resolved.chapter);
        }
      })
      .catch(() => {
        if (live) setLoadError("This translation could not be loaded. It may not be saved for offline use yet.");
      });
    return () => {
      live = false;
    };
    // Re-resolve when the translation changes; the place is corrected once the
    // new manifest arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [translation]);

  useEffect(() => {
    if (!books || pane !== "browse") return;
    let live = true;
    setVerses(null);
    loadChapter(translation, place.book.id, place.chapter).then((v) => {
      if (live) setVerses(v);
    });
    return () => {
      live = false;
    };
  }, [books, translation, place.book.id, place.chapter, pane]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [place.book.id, place.chapter, pane, lectionary]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "SELECT" || tag === "INPUT" || tag === "TEXTAREA") return;
      if (rsvpOpen || pane !== "browse") return;
      if (e.key === "ArrowLeft" && prev) {
        e.preventDefault();
        onPlaceChange(prev.book, prev.chapter);
      }
      if (e.key === "ArrowRight" && next) {
        e.preventDefault();
        onPlaceChange(next.book, next.chapter);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prev, next, onPlaceChange, rsvpOpen, pane]);

  const fs = useFontSizeClass();
  const chapters = Array.from({ length: place.book.chapters }, (_, i) => i + 1);

  function go(nextBook: string, nextChapter: number) {
    onPlaceChange(nextBook, nextChapter);
  }

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-rule/80 bg-paper/90 backdrop-blur-sm">
        <div className="mx-auto max-w-3xl px-4 py-3 flex items-center gap-2">
          <div className="flex-1 min-w-0">
            <p className="font-ui text-xs tracking-widest uppercase text-rubric">Holy Scripture</p>
            <h1 className={cn("font-display text-xl text-ink leading-tight", !controlsOpen && "max-sm:hidden")}>
              {TRANSLATION_LABEL[translation]}
            </h1>
          </div>
          <Button variant="ghost" size="icon" onClick={() => setSettingsOpen(true)} aria-label="Settings">
            <Settings2 className="size-5" />
          </Button>
          <button
            type="button"
            className="sm:hidden shrink-0 min-h-11 px-2 font-ui text-xs uppercase tracking-wide text-muted"
            aria-expanded={controlsOpen}
            aria-controls="bible-controls"
            onClick={() => setControlsOpen((open) => !open)}
          >
            {controlsOpen ? "Hide" : "Show"}
          </button>
        </div>

        {!controlsOpen ? (
          <p className="sm:hidden mx-auto max-w-3xl px-4 pb-3 text-center font-ui text-sm text-ink truncate">
            {pane === "lessons"
              ? `${longDate(lessonsDate)} · ${translation.toUpperCase()}`
              : `${place.book.name} ${place.chapter} · ${translation.toUpperCase()}`}
          </p>
        ) : null}

        <div
          id="bible-controls"
          className={cn(
            "mx-auto max-w-3xl px-4 pb-3 flex flex-col gap-2",
            !controlsOpen && "max-sm:hidden",
          )}
        >
          <div className="flex rounded-[var(--radius-md)] bg-paper-deep p-1 gap-1">
            {(
              [
                { id: "lessons", label: "Daily lessons" },
                { id: "browse", label: "Browse" },
              ] as const
            ).map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => onPaneChange(o.id)}
                className={cn(
                  "flex-1 min-h-11 px-2 text-sm rounded-[var(--radius-sm)] font-ui uppercase tracking-wide",
                  pane === o.id ? "bg-paper text-ink shadow-[var(--shadow-border)]" : "text-muted",
                )}
              >
                {o.label}
              </button>
            ))}
          </div>

          <div className="flex rounded-[var(--radius-md)] bg-paper-deep p-1 gap-1">
            {(["kjv", "web"] as Translation[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => patch({ translation: id })}
                className={cn(
                  "flex-1 min-h-11 px-2 text-sm rounded-[var(--radius-sm)] font-ui uppercase tracking-wide",
                  translation === id ? "bg-paper text-ink shadow-[var(--shadow-border)]" : "text-muted",
                )}
              >
                {id}
              </button>
            ))}
          </div>

          {pane === "lessons" ? (
            <DailyLessonToolbar date={lessonsDate} onDateChange={onDateChange} />
          ) : null}

          {pane === "browse" ? (
            <>
              <div className="flex gap-2">
                <label className="flex-1 min-w-0">
                  <span className="sr-only">Book</span>
                  <select
                    className="bible-select w-full"
                    value={place.book.id}
                    disabled={!books}
                    onChange={(e) => go(e.target.value, 1)}
                  >
                    {(Object.keys(TESTAMENT_LABEL) as Array<keyof typeof TESTAMENT_LABEL>).map((key) =>
                      groups[key].length ? (
                        <optgroup key={key} label={TESTAMENT_LABEL[key]}>
                          {groups[key].map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.name}
                            </option>
                          ))}
                        </optgroup>
                      ) : null,
                    )}
                  </select>
                </label>
                <label className="w-24 shrink-0">
                  <span className="sr-only">Chapter</span>
                  <select
                    className="bible-select w-full"
                    value={place.chapter}
                    disabled={!books}
                    onChange={(e) => go(place.book.id, Number(e.target.value))}
                  >
                    {chapters.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Previous chapter"
                  disabled={!prev}
                  onClick={() => prev && go(prev.book, prev.chapter)}
                >
                  <ChevronLeft className="size-5" />
                </Button>
                <p className="flex-1 text-center font-display text-base text-ink leading-tight">
                  {place.book.name} {place.chapter}
                </p>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Next chapter"
                  disabled={!next}
                  onClick={() => next && go(next.book, next.chapter)}
                >
                  <ChevronRight className="size-5" />
                </Button>
              </div>
              <RsvpLaunch className="w-full" disabled={!verses?.length} onClick={() => setRsvpOpen(true)} />
            </>
          ) : null}
        </div>
      </header>

      {pane === "lessons" ? (
        <DailyLessonsView date={lessonsDate} />
      ) : (
        <main className={cn("office-prose mx-auto max-w-2xl px-5 py-8 pb-32", fs)}>
          <p className="text-center font-ui text-xs tracking-widest uppercase text-rubric mb-2">
            {place.book.name}
          </p>
          <h2 className="font-display text-center text-3xl tracking-tight mb-8">Chapter {place.chapter}</h2>

          {loadError ? (
              <p className="text-rubric text-center font-ui text-sm">{loadError}</p>
            ) : verses === null ? (
            <p className="text-muted text-center font-ui text-sm">Loading Holy Scripture…</p>
          ) : verses.length === 0 ? (
            <p className="text-muted text-center font-ui text-sm">
              This chapter could not be found in this translation.
            </p>
          ) : (
            <div className="space-y-1">
              {verses.map((v) => (
                <p key={`${v.book}-${v.chapter}-${v.verse}`}>
                  <span className="verse-num">{v.verse}</span>
                  {v.text}
                </p>
              ))}
            </div>
          )}

          <div className="mt-10 pt-6 border-t border-rule/80 flex gap-2">
            <Button
              variant="outline"
              className="flex-1"
              disabled={!prev}
              onClick={() => prev && go(prev.book, prev.chapter)}
            >
              <ChevronLeft className="size-4" />
              Previous
            </Button>
            <Button
              variant="outline"
              className="flex-1"
              disabled={!next}
              onClick={() => next && go(next.book, next.chapter)}
            >
              Next
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </main>
      )}

      <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <RsvpReader
        open={pane === "browse" && rsvpOpen}
        onClose={() => setRsvpOpen(false)}
        title={`${place.book.name} ${place.chapter}`}
        subtitle={TRANSLATION_LABEL[translation]}
        verses={verses ?? []}
      />
    </div>
  );
}
