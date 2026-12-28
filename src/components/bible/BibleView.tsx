import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SettingsButton } from "@/components/settings/SettingsButton";
import { RsvpLaunch } from "@/components/rsvp/RsvpLaunch";
import { Notice } from "@/components/ui/notice";
import { PageHeader, RollupButton } from "@/components/ui/page-header";
import { PrintButton } from "@/components/ui/print-button";
import { Segmented, type SegmentedOption } from "@/components/ui/segmented";
import { VerseList } from "@/components/ui/verse-list";
import { DailyLessonToolbar, DailyLessonsView } from "@/components/bible/DailyLessonsView";
import {
  adjacentChapter,
  groupBooks,
  loadChapter,
  loadManifest,
  resolvePlace,
  TRANSLATION_LABEL,
  type BibleBookMeta,
} from "@/lib/office/bible";
import { longDate } from "@/lib/office/calendar";
import { useOfficeStore } from "@/lib/office/settings";
import { useFontSizeClass } from "@/lib/office/use-font-size";
import type { BiblePane, Translation } from "@/lib/office/types";
import { triggerPagePrint } from "@/lib/print";
import { overlayOpen, useUiStore } from "@/lib/ui-store";
import { useHeaderRollup } from "@/lib/use-header-rollup";
import { useLoaded } from "@/lib/use-loaded";
import { cn } from "@/lib/utils";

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
  const openRsvp = useUiStore((s) => s.openRsvp);

  const translation = useOfficeStore((s) => s.translation);
  const lectionary = useOfficeStore((s) => s.lectionary);
  const patch = useOfficeStore((s) => s.patch);
  const manifest = useLoaded(useCallback(() => loadManifest(translation), [translation]));
  // The books in hand stay while another translation's are on their way, so
  // the place does not jump to Genesis and back.
  if (manifest.state === "ready" && manifest.value !== books) setBooks(manifest.value);
  const place = useMemo(
    () => resolvePlace(books ?? [], bookId, chapter),
    [books, bookId, chapter],
  );
  const groups = useMemo(() => groupBooks(books ?? []), [books]);
  const prev = books ? adjacentChapter(books, place.book.id, place.chapter, -1) : null;
  const next = books ? adjacentChapter(books, place.book.id, place.chapter, 1) : null;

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
          rolledUp
            ? pane === "lessons"
              ? longDate(lessonsDate)
              : `${place.book.name} ${place.chapter}`
            : TRANSLATION_LABEL[translation]
        }
        titleClassName={rolledUp ? "truncate" : undefined}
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
        <div className="mx-auto max-w-3xl px-4 pb-3 flex flex-col gap-2">
          <Segmented look="bar" value={pane} options={PANES} onChange={onPaneChange} />
          <Segmented
            look="bar"
            value={translation}
            options={TRANSLATIONS}
            onChange={(id) => patch({ translation: id })}
          />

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
              <RsvpLaunch className="w-full" disabled={!verses.length} onClick={readRsvp} />
            </>
          ) : null}
        </div>
      </PageHeader>

      {pane === "lessons" ? (
        <DailyLessonsView date={lessonsDate} />
      ) : (
        <main className={cn("office-prose mx-auto max-w-2xl px-5 py-8 pb-32 print:py-0 print:pb-0", fs)}>
          <div className="print-keep-next">
            <p className="text-center font-ui text-xs tracking-widest uppercase text-rubric mb-2">
              {place.book.name}
            </p>
            <h2 className="font-display text-center text-3xl tracking-tight mb-8 print:mb-1">
              Chapter {place.chapter}
            </h2>
            <p className="hidden print:block text-center font-ui text-xs text-muted mb-6">
              {TRANSLATION_LABEL[translation]}
            </p>
          </div>

          {manifest.state === "failed" ? (
            <Notice failed>This translation could not be loaded. It may not be saved for offline use yet.</Notice>
          ) : loaded.state === "failed" ? (
            <Notice failed>This chapter could not be loaded. It may not be saved for offline use yet.</Notice>
          ) : loaded.state === "loading" ? (
            <Notice>Loading Holy Scripture…</Notice>
          ) : verses.length === 0 ? (
            <Notice>This chapter could not be found in this translation.</Notice>
          ) : (
            <VerseList look="reading" verses={verses} />
          )}

          <div className="mt-10 pt-6 border-t border-rule/80 flex gap-2 print:hidden">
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
    </div>
  );
}
