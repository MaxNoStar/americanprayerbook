import { ChevronLeft, ChevronRight, Sunrise, Sunset } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RsvpLaunch } from "@/components/rsvp/RsvpLaunch";
import { Notice } from "@/components/ui/notice";
import { Segmented, type SegmentedOption } from "@/components/ui/segmented";
import { VerseList } from "@/components/ui/verse-list";
import { longDate } from "@/lib/office/calendar";
import { TRANSLATION_LABEL, type LoadedVerse } from "@/lib/office/bible";
import { LECTIONARY_LABEL, resolveOffice } from "@/lib/office/lectionary";
import { todayIso } from "@/lib/office/today";
import { useOfficeStore } from "@/lib/office/settings";
import { useFontSizeClass } from "@/lib/office/use-font-size";
import { useLesson } from "@/lib/office/use-lesson";
import type { LectionaryId, Translation } from "@/lib/office/types";
import { useUiStore } from "@/lib/ui-store";
import { addDays, cn, isoDate } from "@/lib/utils";

const LECTIONARIES: SegmentedOption<LectionaryId>[] = [
  { id: "1928", label: "American" },
  { id: "1662", label: "1662" },
  { id: "1871", label: "1871" },
];

function LessonCard({
  heading,
  reference,
  translation,
  onRsvp,
}: {
  heading: string;
  reference: string;
  translation: Translation;
  onRsvp: (verses: LoadedVerse[]) => void;
}) {
  const lesson = useLesson(reference, translation);
  const verses = lesson.state === "ready" ? lesson.value : [];
  return (
    <section className="my-6">
      <div className="print-keep-next">
        <h3 className="font-display text-center text-lg tracking-wide mb-1">{heading}</h3>
        <p className="text-center text-sm text-muted font-ui mb-3">{reference || "—"}</p>
      </div>
      {verses.length ? (
        <div className="flex justify-center mb-4 print:hidden">
          <RsvpLaunch onClick={() => onRsvp(verses)} />
        </div>
      ) : null}
      {!reference ? (
        <p className="rubric text-center">No lesson appointed.</p>
      ) : lesson.state === "loading" ? (
        <Notice>Loading Holy Scripture…</Notice>
      ) : lesson.state === "failed" ? (
        <Notice failed>This lesson could not be loaded. It may not be saved for offline use yet.</Notice>
      ) : verses.length === 0 ? (
        <Notice>The appointed passage could not be found in this translation.</Notice>
      ) : (
        <VerseList look="reading" verses={verses} />
      )}
    </section>
  );
}

export function DailyLessonToolbar({
  date,
  onDateChange,
}: {
  date: Date;
  onDateChange: (iso: string) => void;
}) {
  const store = useOfficeStore();
  const dateIso = isoDate(date);
  const cal = resolveOffice(date, "mp", store).calendar;
  const todayKey = todayIso();

  return (
    <>
      <Segmented
        look="bar"
        value={store.lectionary}
        options={LECTIONARIES}
        onChange={(lectionary) => store.patch({ lectionary })}
      />

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          aria-label="Previous day"
          onClick={() => onDateChange(isoDate(addDays(date, -1)))}
        >
          <ChevronLeft className="size-5" />
        </Button>
        <div className="flex-1 min-w-0 text-center">
          <p className="font-display text-base text-ink leading-tight">{longDate(date)}</p>
          <p className="font-ui text-xs text-muted mt-0.5">{cal.sundayName}</p>
        </div>
        <Button
          variant="outline"
          size="icon"
          aria-label="Next day"
          onClick={() => onDateChange(isoDate(addDays(date, 1)))}
        >
          <ChevronRight className="size-5" />
        </Button>
      </div>
      {dateIso !== todayKey ? (
        <button
          type="button"
          className="min-h-11 w-full rounded-[var(--radius-md)] bg-paper-deep px-3 font-ui text-sm text-ink"
          onClick={() => onDateChange(todayKey)}
        >
          Today
        </button>
      ) : null}
    </>
  );
}

export function DailyLessonsView({ date }: { date: Date }) {
  const store = useOfficeStore();
  const mp = resolveOffice(date, "mp", store);
  const ep = resolveOffice(date, "ep", store);
  const openRsvp = useUiStore((s) => s.openRsvp);
  const fs = useFontSizeClass();

  return (
    <main className={cn("office-prose mx-auto max-w-2xl px-5 py-8 pb-32 print:py-0 print:pb-0", fs)}>
      <div className="print-keep-next">
        <p className="text-center font-ui text-xs tracking-widest uppercase text-rubric mb-2">
          Appointed this day
        </p>
        <h2 className="font-display text-center text-2xl tracking-tight mb-2">Daily lessons</h2>
        <p className="hidden print:block text-center font-display text-base text-ink mb-1">
          {longDate(date)} · {mp.calendar.sundayName}
        </p>
        <p className="text-center font-ui text-xs text-muted mb-8 print:mb-6">
          {LECTIONARY_LABEL[store.lectionary]} · {TRANSLATION_LABEL[store.translation]}
        </p>
      </div>

      <section className="mb-10">
        <div className="print-keep-next">
          <p className="flex items-center justify-center gap-2 font-ui text-xs tracking-widest uppercase text-rubric mb-4">
            <Sunrise className="size-4" />
            Morning Prayer
          </p>
        </div>
        <LessonCard
          heading="The First Lesson"
          reference={mp.first}
          translation={store.translation}
          onRsvp={(verses) =>
            openRsvp({ title: mp.first, subtitle: "Morning Prayer · First Lesson", verses })
          }
        />
        <LessonCard
          heading="The Second Lesson"
          reference={mp.second}
          translation={store.translation}
          onRsvp={(verses) =>
            openRsvp({ title: mp.second, subtitle: "Morning Prayer · Second Lesson", verses })
          }
        />
      </section>

      <section>
        <div className="print-keep-next">
          <p className="flex items-center justify-center gap-2 font-ui text-xs tracking-widest uppercase text-rubric mb-4">
            <Sunset className="size-4" />
            Evening Prayer
          </p>
        </div>
        <LessonCard
          heading="The First Lesson"
          reference={ep.first}
          translation={store.translation}
          onRsvp={(verses) =>
            openRsvp({ title: ep.first, subtitle: "Evening Prayer · First Lesson", verses })
          }
        />
        <LessonCard
          heading="The Second Lesson"
          reference={ep.second}
          translation={store.translation}
          onRsvp={(verses) =>
            openRsvp({ title: ep.second, subtitle: "Evening Prayer · Second Lesson", verses })
          }
        />
      </section>
    </main>
  );
}
