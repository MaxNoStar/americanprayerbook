import { useMemo } from "react";
import { ChevronLeft, ChevronRight, Sunrise, Sunset } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { Button } from "@/components/ui/button";
import { RsvpLaunch } from "@/components/rsvp/RsvpLaunch";
import { Notice } from "@/components/ui/notice";
import type { SegmentedOption } from "@/components/ui/segmented";
import { VerseList } from "@/components/ui/verse-list";
import { liturgicalDay, longDate } from "@/lib/office/calendar";
import { TRANSLATION_LABEL, type LoadedVerse } from "@/lib/office/bible";
import { LECTIONARY_LABEL, resolveOffice } from "@/lib/office/lectionary";
import { todayIso } from "@/lib/office/today";
import { selectSettings, useOfficeStore } from "@/lib/office/settings";
import { useFontSizeClass } from "@/lib/office/use-font-size";
import { useLesson } from "@/lib/office/use-lesson";
import { useSetting } from "@/lib/office/use-setting";
import type { LectionaryId, Translation } from "@/lib/office/types";
import { useUiStore } from "@/lib/ui-store";
import { addDays, cn, isoDate } from "@/lib/utils";

const LECTIONARIES: SegmentedOption<LectionaryId>[] = [
  { id: "1928", label: "American" },
  { id: "1662", label: "1662" },
  { id: "1871", label: "1871" },
];

function shortDate(d: Date): string {
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** Mobile full-width bar segmented control that compacts into a desktop capsule well. */
export function ToolbarSegmented<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  uppercaseDesktop = false,
}: {
  value: T;
  options: readonly SegmentedOption<T>[];
  onChange: (value: T) => void;
  ariaLabel: string;
  uppercaseDesktop?: boolean;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="flex gap-1 rounded-[var(--radius-md)] bg-paper-deep p-1 md:inline-flex md:items-center md:gap-0.5 md:rounded-[var(--radius-sm)] md:bg-paper-deep/75 md:p-0.5"
    >
      {options.map((o) => {
        const active = value === o.id;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.id)}
            className={cn(
              "flex-1 min-h-11 rounded-[var(--radius-sm)] px-2 font-ui text-sm uppercase tracking-wide transition-[background-color,color,box-shadow] duration-150 md:flex-none md:whitespace-nowrap md:px-2 md:text-xs",
              !uppercaseDesktop && "md:normal-case md:tracking-normal",
              active
                ? "bg-paper text-ink shadow-[var(--shadow-border)] md:font-medium"
                : "text-muted hover:text-ink",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

function LessonCard({
  id,
  heading,
  reference,
  translation,
  rsvpLabel,
  onRsvp,
}: {
  id: string;
  heading: string;
  reference: string;
  translation: Translation;
  rsvpLabel: string;
  onRsvp: (verses: LoadedVerse[]) => void;
}) {
  const lesson = useLesson(reference, translation);
  const verses = lesson.state === "ready" ? lesson.value : [];
  return (
    <section id={id} className="my-6 scroll-mt-[calc(var(--page-header-h,8rem)+1rem)]!">
      <div className="print-keep-next">
        <h3 className="font-display text-center text-lg tracking-wide mb-1">{heading}</h3>
        <p className="text-center text-sm text-muted font-ui mb-3">{reference || "—"}</p>
      </div>
      {verses.length ? (
        <div className="flex justify-center mb-4 print:hidden">
          <RsvpLaunch label={rsvpLabel} onClick={() => onRsvp(verses)} />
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
  const [lectionary, setLectionary] = useSetting("lectionary");
  const [prayerBook] = useSetting("prayerBook");
  const dateIso = isoDate(date);
  const cal = useMemo(() => liturgicalDay(date, prayerBook), [date, prayerBook]);
  const todayKey = todayIso();

  return (
    <>
      <ToolbarSegmented
        ariaLabel="Lectionary"
        value={lectionary}
        options={LECTIONARIES}
        onChange={setLectionary}
      />

      <span className="hidden md:block h-5 w-px bg-rule/50 shrink-0" aria-hidden="true" />

      <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-1">
        <div className="flex items-center gap-2 md:gap-0.5">
          <Button
            variant="outline"
            size="icon"
            className="md:border-transparent md:bg-transparent md:shadow-none md:backdrop-blur-none md:rounded-full md:hover:border-transparent md:hover:bg-paper-deep/60"
            aria-label="Previous day"
            onClick={() => onDateChange(isoDate(addDays(date, -1)))}
          >
            <ChevronLeft className="size-5" />
          </Button>
          <div className="flex-1 min-w-0 text-center md:flex-none md:px-1">
            <p className="font-display text-base text-ink leading-tight md:hidden">
              {longDate(date)}
            </p>
            <p className="font-ui text-xs text-muted mt-0.5 md:hidden">{cal.sundayName}</p>
            <p
              title={`${longDate(date)} · ${cal.sundayName}`}
              className="hidden md:block whitespace-nowrap font-ui text-xs font-medium tabular-nums text-ink"
            >
              {shortDate(date)}
            </p>
          </div>
          <Button
            variant="outline"
            size="icon"
            className="md:border-transparent md:bg-transparent md:shadow-none md:backdrop-blur-none md:rounded-full md:hover:border-transparent md:hover:bg-paper-deep/60"
            aria-label="Next day"
            onClick={() => onDateChange(isoDate(addDays(date, 1)))}
          >
            <ChevronRight className="size-5" />
          </Button>
        </div>
        {dateIso !== todayKey ? (
          <button
            type="button"
            className="min-h-11 w-full rounded-[var(--radius-md)] bg-paper-deep px-3 font-ui text-sm text-ink md:w-auto md:rounded-full md:border md:border-rule/50 md:bg-paper/75 md:px-2.5 md:text-xs md:font-medium md:transition-colors md:duration-150 md:hover:border-rule/75 md:hover:bg-paper-deep/60"
            onClick={() => onDateChange(todayKey)}
          >
            Today
          </button>
        ) : null}
      </div>
    </>
  );
}

export function DailyLessonsView({ date }: { date: Date }) {
  const settings = useOfficeStore(useShallow(selectSettings));
  const mp = useMemo(() => resolveOffice(date, "mp", settings), [date, settings]);
  const ep = useMemo(() => resolveOffice(date, "ep", settings), [date, settings]);
  const openRsvp = useUiStore((s) => s.openRsvp);
  const fs = useFontSizeClass();

  const jumpLinks = [
    { id: "mp-1", label: "Morning · First", reference: mp.first },
    { id: "mp-2", label: "Morning · Second", reference: mp.second },
    { id: "ep-1", label: "Evening · First", reference: ep.first },
    { id: "ep-2", label: "Evening · Second", reference: ep.second },
  ];

  return (
    <main
      className={cn(
        "office-prose mx-auto max-w-2xl px-5 py-8 pb-32 md:max-w-[44rem] md:px-8 md:pt-10 print:py-0 print:pt-0 print:pb-0",
        fs,
      )}
    >
      <div className="print-keep-next">
        <p className="text-center font-ui text-xs tracking-widest uppercase text-rubric mb-2">
          Appointed this day
        </p>
        <h2 className="font-display text-center text-2xl tracking-tight mb-2">Daily lessons</h2>
        <p className="hidden md:block print:block text-center font-display text-base text-ink mb-1">
          {longDate(date)} · {mp.calendar.sundayName}
        </p>
        <p className="text-center font-ui text-xs text-muted mb-8 md:mb-5 print:mb-6">
          {LECTIONARY_LABEL[settings.lectionary]} · {TRANSLATION_LABEL[settings.translation]}
        </p>
      </div>

      <nav
        aria-label="Jump to lesson"
        className="hidden md:flex md:flex-wrap md:justify-center md:gap-1.5 md:mb-8 print:hidden"
      >
        {jumpLinks.map((link) => (
          <a
            key={link.id}
            href={`#${link.id}`}
            title={link.reference || undefined}
            className="inline-flex min-h-11 items-center rounded-full border border-rule/45 bg-paper/70 px-3.5 font-ui text-xs text-ink-soft backdrop-blur-xs transition-colors duration-150 hover:border-rule/75 hover:bg-paper-deep/60 hover:text-ink"
          >
            {link.label}
          </a>
        ))}
      </nav>

      <section className="mb-10">
        <div className="print-keep-next">
          <p className="flex items-center justify-center gap-2 font-ui text-xs tracking-widest uppercase text-rubric mb-4">
            <Sunrise className="size-4" />
            Morning Prayer
          </p>
        </div>
        <LessonCard
          id="mp-1"
          heading="The First Lesson"
          reference={mp.first}
          translation={settings.translation}
          rsvpLabel="Read Morning Prayer First Lesson one word at a time"
          onRsvp={(verses) =>
            openRsvp({ title: mp.first, subtitle: "Morning Prayer · First Lesson", verses })
          }
        />
        <div
          aria-hidden="true"
          className="hidden md:block mx-auto my-8 h-px w-10 bg-rule/55 print:hidden"
        />
        <LessonCard
          id="mp-2"
          heading="The Second Lesson"
          reference={mp.second}
          translation={settings.translation}
          rsvpLabel="Read Morning Prayer Second Lesson one word at a time"
          onRsvp={(verses) =>
            openRsvp({ title: mp.second, subtitle: "Morning Prayer · Second Lesson", verses })
          }
        />
      </section>

      <section className="hairline-t md:mt-14 md:pt-12 print:mt-0 print:pt-0">
        <div className="print-keep-next">
          <p className="flex items-center justify-center gap-2 font-ui text-xs tracking-widest uppercase text-rubric mb-4">
            <Sunset className="size-4" />
            Evening Prayer
          </p>
        </div>
        <LessonCard
          id="ep-1"
          heading="The First Lesson"
          reference={ep.first}
          translation={settings.translation}
          rsvpLabel="Read Evening Prayer First Lesson one word at a time"
          onRsvp={(verses) =>
            openRsvp({ title: ep.first, subtitle: "Evening Prayer · First Lesson", verses })
          }
        />
        <div
          aria-hidden="true"
          className="hidden md:block mx-auto my-8 h-px w-10 bg-rule/55 print:hidden"
        />
        <LessonCard
          id="ep-2"
          heading="The Second Lesson"
          reference={ep.second}
          translation={settings.translation}
          rsvpLabel="Read Evening Prayer Second Lesson one word at a time"
          onRsvp={(verses) =>
            openRsvp({ title: ep.second, subtitle: "Evening Prayer · Second Lesson", verses })
          }
        />
      </section>
    </main>
  );
}
