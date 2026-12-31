import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { KalendarSheet } from "@/components/office/KalendarSheet";
import { Button } from "@/components/ui/button";
import { SettingsButton } from "@/components/settings/SettingsButton";
import { RsvpLaunch } from "@/components/rsvp/RsvpLaunch";
import { Notice } from "@/components/ui/notice";
import { PageHeader, RollupButton } from "@/components/ui/page-header";
import { PrintButton } from "@/components/ui/print-button";
import type { SegmentedOption } from "@/components/ui/segmented";
import { VerseList } from "@/components/ui/verse-list";
import {
  DailyLessonToolbar,
  DailyLessonsView,
  ToolbarSegmented,
} from "@/components/bible/DailyLessonsView";
import {
  adjacentChapter,
  groupBooks,
  loadChapter,
  loadManifest,
  resolvePlace,
  TRANSLATION_LABEL,
  type BibleBookMeta,
} from "@/lib/office/bible";
import { liturgicalDay, longDate } from "@/lib/office/calendar";
import { useOfficeStore } from "@/lib/office/settings";
import { useFontSizeClass } from "@/lib/office/use-font-size";
import type { BiblePane, Translation } from "@/lib/office/types";
import { triggerPagePrint } from "@/lib/print";
import { overlayOpen, useUiStore } from "@/lib/ui-store";
import { useHeaderRollup } from "@/lib/use-header-rollup";
import { useLoaded } from "@/lib/use-loaded";
import { cn, isoDate } from "@/lib/utils";

const TESTAMENT_LABEL = {
  ot: "Old Testament",
  apocrypha: "Apocrypha",
  nt: "New Testament",
} as const;

const PANES: SegmentedOption<BiblePane>[] = [
  { id: "lessons", label: "Daily lessons" },
  { id: "browse", label: "Browse" },
];

const TRANSLATIONS: SegmentedOption<Translation>[] = [
  { id: "kjv", label: "kjv" },
  { id: "web", label: "web" },
];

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
  const [rolledUp, toggleRollup] = useHeaderRollup("bible");
  const [books, setBooks] = useState<BibleBookMeta[] | null>(null);
  const [kalendarOpen, setKalendarOpen] = useState(false);
  const closeKalendar = useCallback(() => setKalendarOpen(false), []);
  const openKalendar = useCallback(() => setKalendarOpen(true), []);
  const openRsvp = useUiStore((s) => s.openRsvp);

  const translation = useOfficeStore((s) => s.translation);
  const lectionary = useOfficeStore((s) => s.lectionary);
  const prayerBook = useOfficeStore((s) => s.prayerBook);
  const patch = useOfficeStore((s) => s.patch);
  const lessonsDayColor = useMemo(
    () => liturgicalDay(lessonsDate, prayerBook).color,
    [lessonsDate, prayerBook],
  );
  const manifest = useLoaded(useCallback(() => loadManifest(translation), [translation]));
  // The books in hand stay while another translation's are on their way, so
  // the place does not jump to Genesis and back.
  if (manifest.state === "ready" && manifest.value !== books) setBooks(manifest.value);
  const place = useMemo(
    () => resolvePlace(books ?? [], bookId, chapter),
    [books, bookId, chapter],
  );
  const groups = useMemo(() => groupBooks(books ?? []), [books]);
  const prev = useMemo(
    () => (books ? adjacentChapter(books, place.book.id, place.chapter, -1) : null),
    [books, place.book.id, place.chapter],
  );
  const next = useMemo(
    () => (books ? adjacentChapter(books, place.book.id, place.chapter, 1) : null),
    [books, place.book.id, place.chapter],
  );
  const prevLabel = useMemo(() => {
    if (!prev || !books) return null;
    const name = books.find((b) => b.id === prev.book)?.name;
    return name ? `${name} ${prev.chapter}` : null;
  }, [prev, books]);
  const nextLabel = useMemo(() => {
    if (!next || !books) return null;
    const name = books.find((b) => b.id === next.book)?.name;
    return name ? `${name} ${next.chapter}` : null;
  }, [next, books]);

  useEffect(() => {
    if (manifest.state !== "ready") return;
    const resolved = resolvePlace(manifest.value, bookId, chapter);
    if (resolved.book.id !== bookId || resolved.chapter !== chapter) {
      onPlaceChange(resolved.book.id, resolved.chapter);
    }
    // Only when a translation's list of books arrives: the place is corrected
    // to what it has.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manifest]);

  const loadPlace = useCallback(
    () => loadChapter(translation, place.book.id, place.chapter),
    [translation, place.book.id, place.chapter],
  );
  const loaded = useLoaded(books && pane === "browse" ? loadPlace : null);
  const verses = loaded.state === "ready" ? loaded.value : [];

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [place.book.id, place.chapter, pane, lectionary]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "SELECT" || tag === "INPUT" || tag === "TEXTAREA") return;
      if (overlayOpen() || pane !== "browse") return;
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
  }, [prev, next, onPlaceChange, pane]);

  const fs = useFontSizeClass();
  const chapters = Array.from({ length: place.book.chapters }, (_, i) => i + 1);

  function readRsvp() {
    openRsvp({
      title: `${place.book.name} ${place.chapter}`,
      subtitle: TRANSLATION_LABEL[translation],
      verses,
    });
  }

  function go(nextBook: string, nextChapter: number) {
    onPlaceChange(nextBook, nextChapter);
  }

  return (
    <div className="min-h-dvh print:min-h-0">
      <PageHeader
        kicker={rolledUp ? `Holy Scripture · ${translation.toUpperCase()}` : "Holy Scripture"}
        title={
          rolledUp ? (
            pane === "lessons" ? (
              <button
                type="button"
                onClick={openKalendar}
                aria-haspopup="dialog"
                aria-expanded={kalendarOpen}
                aria-label={`${longDate(lessonsDate)}: open the kalendar`}
                className="-mx-1.5 inline-flex max-w-full items-center gap-2 rounded-[var(--radius-sm)] px-1.5 py-0.5 text-left transition-colors duration-150 hover:bg-paper-deep/60"
              >
                <span
                  aria-hidden="true"
                  data-lit-color={lessonsDayColor}
                  className="lit-swatch size-2.5 shrink-0 rounded-full"
                />
                <CalendarDays className="size-4 shrink-0 text-muted" />
                <span className="truncate">{longDate(lessonsDate)}</span>
              </button>
            ) : (
              `${place.book.name} ${place.chapter}`
            )
          ) : (
            TRANSLATION_LABEL[translation]
          )
        }
        titleClassName={rolledUp && pane !== "lessons" ? "truncate" : undefined}
        containerClassName="md:max-w-[44rem] md:px-8"
        hideInPrint
        rolledUp={rolledUp}
        controlsId="bible-controls"
        actions={
          <div className="flex shrink-0 items-center">
            <PrintButton
              label={pane === "browse" ? "Print this chapter" : "Print today’s lessons"}
              disabled={pane === "browse" && loaded.state === "loading"}
              onClick={() =>
                void triggerPagePrint(
                  pane === "browse"
                    ? `${place.book.name} ${place.chapter} (${translation.toUpperCase()})`
                    : `Daily Lessons — ${longDate(lessonsDate)}`,
                )
              }
            />
            <RollupButton
              rolledUp={rolledUp}
              onToggle={toggleRollup}
              controlsId="bible-controls"
            />
            <SettingsButton />
          </div>
        }
      >
        <div className="mx-auto max-w-3xl px-4 pb-3 md:max-w-[44rem] md:px-8 md:pb-3.5">
          <div className="flex flex-col gap-1.5 rounded-[var(--radius-md)] border border-rule/45 bg-paper/75 p-1.5 shadow-[var(--shadow-border)] md:flex-row md:flex-wrap md:items-center md:bg-paper/82 md:p-1">
            <div className="flex items-center gap-1.5 md:contents">
              <ToolbarSegmented
                ariaLabel="Bible view"
                value={pane}
                options={PANES}
                className="flex-1 min-w-0 md:flex-none"
                onChange={onPaneChange}
              />
              <span className="hidden md:block h-5 w-px bg-rule/50 shrink-0" aria-hidden="true" />
              <ToolbarSegmented
                ariaLabel="Bible translation"
                value={translation}
                options={TRANSLATIONS}
                uppercase
                className="shrink-0"
                onChange={(id) => patch({ translation: id })}
              />
            </div>
            <span className="hidden md:block h-5 w-px bg-rule/50 shrink-0" aria-hidden="true" />

            {pane === "lessons" ? (
              <DailyLessonToolbar
                date={lessonsDate}
                kalendarOpen={kalendarOpen}
                onOpenKalendar={openKalendar}
                onDateChange={onDateChange}
              />
            ) : null}

            {pane === "browse" ? (
              <div className="flex items-center gap-1 md:flex-1 md:min-w-[20rem] md:gap-1.5">
                <Button
                  variant="ghost"
                  size="icon"
                  className="min-w-11 min-h-11 shrink-0 md:order-3 md:-mr-1"
                  aria-label="Previous chapter"
                  disabled={!prev}
                  onClick={() => prev && go(prev.book, prev.chapter)}
                >
                  <ChevronLeft className="size-5" />
                </Button>
                <label className="min-w-0 flex-1 md:order-1 md:min-w-[9.5rem]">
                  <span className="sr-only">Book</span>
                  <select
                    className="bible-select w-full px-2.5! md:px-3!"
                    value={place.book.id}
                    disabled={!books}
                    onChange={(e) => go(e.target.value, 1)}
                  >
                    {(Object.keys(TESTAMENT_LABEL) as Array<keyof typeof TESTAMENT_LABEL>).map(
                      (key) =>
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
                <label className="w-16 shrink-0 md:order-2 md:w-auto">
                  <span className="sr-only">Chapter</span>
                  <select
                    className="bible-select w-full px-2! md:w-auto md:min-w-[4rem] md:px-3!"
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
                <Button
                  variant="ghost"
                  size="icon"
                  className="min-w-11 min-h-11 shrink-0 md:order-4"
                  aria-label="Next chapter"
                  disabled={!next}
                  onClick={() => next && go(next.book, next.chapter)}
                >
                  <ChevronRight className="size-5" />
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      </PageHeader>

      {pane === "lessons" ? (
        <DailyLessonsView date={lessonsDate} />
      ) : (
        <main
          className={cn(
            "office-prose mx-auto max-w-2xl px-5 pt-7 pb-28 md:max-w-[44rem] md:px-8 md:pt-10 md:pb-32 print:py-0 print:pt-0 print:pb-0",
            fs,
          )}
        >
          <div className="print-keep-next">
            <p className="text-center font-ui text-xs tracking-widest uppercase text-rubric mb-2">
              {place.book.name}
            </p>
            <h2 className="font-display text-center text-3xl tracking-tight mb-0 print:mb-1">
              Chapter {place.chapter}
            </h2>
            <p className="hidden print:block text-center font-ui text-xs text-muted mb-6">
              {TRANSLATION_LABEL[translation]}
            </p>
          </div>
          <div className="mt-3 flex justify-center print:hidden">
            <RsvpLaunch disabled={!verses.length} onClick={readRsvp} />
          </div>
          <div aria-hidden="true" className="mx-auto my-6 h-px w-10 bg-rule/55 print:hidden" />

          {manifest.state === "failed" ? (
            <Notice failed>
              This translation could not be loaded. It may not be saved for offline use yet.
            </Notice>
          ) : loaded.state === "failed" ? (
            <Notice failed>
              This chapter could not be loaded. It may not be saved for offline use yet.
            </Notice>
          ) : loaded.state === "loading" ? (
            <Notice>Loading Holy Scripture…</Notice>
          ) : verses.length === 0 ? (
            <Notice>This chapter could not be found in this translation.</Notice>
          ) : (
            <VerseList look="reading" verses={verses} />
          )}

          <nav
            aria-label="Chapter navigation"
            className="hairline-t mt-10 pt-6 flex items-center gap-2 md:mt-12 md:justify-between print:hidden"
          >
            <Button
              variant="outline"
              className="flex-1 min-h-11 rounded-full px-4 md:flex-none"
              disabled={!prev}
              onClick={() => prev && go(prev.book, prev.chapter)}
            >
              <ChevronLeft className="size-4 shrink-0" />
              <span className={prevLabel ? "md:hidden" : undefined}>Previous</span>
              {prevLabel ? <span className="hidden md:inline">{prevLabel}</span> : null}
            </Button>
            <Button
              variant="outline"
              className="flex-1 min-h-11 rounded-full px-4 md:flex-none"
              disabled={!next}
              onClick={() => next && go(next.book, next.chapter)}
            >
              <span className={nextLabel ? "md:hidden" : undefined}>Next</span>
              {nextLabel ? <span className="hidden md:inline">{nextLabel}</span> : null}
              <ChevronRight className="size-4 shrink-0" />
            </Button>
          </nav>
        </main>
      )}

      <KalendarSheet
        open={kalendarOpen && pane === "lessons"}
        date={lessonsDate}
        onClose={closeKalendar}
        onPick={(d) => {
          onDateChange(isoDate(d));
          setKalendarOpen(false);
        }}
      />
    </div>
  );
}
