import { useCallback, useState } from "react";
import { ChevronLeft, ChevronRight, Sunrise, Sunset } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RsvpLaunch } from "@/components/rsvp/RsvpLaunch";
import { RsvpReader } from "@/components/rsvp/RsvpReader";
import { Notice } from "@/components/ui/notice";
import { longDate } from "@/lib/office/calendar";
import { loadLesson, type LoadedVerse } from "@/lib/office/bible";
import { LECTIONARY_LABEL, resolveOffice } from "@/lib/office/lectionary";
import { useOfficeStore } from "@/lib/office/settings";
import { useFontSizeClass } from "@/lib/office/use-font-size";
import type { LectionaryId, Translation } from "@/lib/office/types";
import { useLoaded } from "@/lib/use-loaded";
import { addDays, cn, isoDate } from "@/lib/utils";

const TRANSLATION_LABEL: Record<Translation, string> = {
  kjv: "King James Version",
  web: "World English Bible",
};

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
  const load = useCallback(() => loadLesson(reference, translation), [reference, translation]);
  const lesson = useLoaded(reference ? load : null);
  const verses = lesson.state === "ready" ? lesson.value : [];
  return (
    <section className="my-6">
      <h3 className="font-display text-center text-lg tracking-wide mb-1">{heading}</h3>
      <p className="text-center text-sm text-muted font-ui mb-3">{reference || "—"}</p>
      {verses.length ? (
        <div className="flex justify-center mb-4">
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
        <div className="space-y-1">
          {verses.map((v) => (
            <p key={`${v.book}-${v.chapter}-${v.verse}`}>
              <span className="verse-num">{v.verse}</span>
              {v.text}
            </p>
          ))}
        </div>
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
  const lectionary: LectionaryId =
    store.lectionary === "1662" || store.lectionary === "1871" ? store.lectionary : "1928";
  const cal = resolveOffice(date, "mp", store).calendar;
  const todayKey = isoDate(new Date());

  return (
    <>
      <div className="flex rounded-[var(--radius-md)] bg-paper-deep p-1 gap-1">
        {([
          { id: "1928", label: "1928" },
          { id: "1662", label: "1662" },
          { id: "1871", label: "1871" },
        ] as const).map((o) => (
          <button
            key={o.id}
            type="button"
            onClick={() => store.patch({ lectionary: o.id })}
            className={cn(
              "flex-1 min-h-11 px-2 text-sm rounded-[var(--radius-sm)] font-ui uppercase tracking-wide",
              lectionary === o.id ? "bg-paper text-ink shadow-[var(--shadow-border)]" : "text-muted",
            )}
          >
            {o.label}
          </button>
        ))}
      </div>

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
  const lectionary: LectionaryId =
    store.lectionary === "1662" || store.lectionary === "1871" ? store.lectionary : "1928";
  const mp = resolveOffice(date, "mp", store);
  const ep = resolveOffice(date, "ep", store);
  const [rsvp, setRsvp] = useState<{ title: string; subtitle: string; verses: LoadedVerse[] } | null>(null);
  const fs = useFontSizeClass();

  return (
    <>
      <main className={cn("office-prose mx-auto max-w-2xl px-5 py-8 pb-32", fs)}>
        <p className="text-center font-ui text-xs tracking-widest uppercase text-rubric mb-2">
          Appointed this day
        </p>
        <h2 className="font-display text-center text-2xl tracking-tight mb-2">Daily lessons</h2>
        <p className="text-center font-ui text-xs text-muted mb-8">
          {LECTIONARY_LABEL[lectionary]} · {TRANSLATION_LABEL[store.translation]}
        </p>

        <section className="mb-10">
          <p className="flex items-center justify-center gap-2 font-ui text-xs tracking-widest uppercase text-rubric mb-4">
            <Sunrise className="size-4" />
            Morning Prayer
          </p>
          <LessonCard
            heading="The First Lesson"
            reference={mp.first}
            translation={store.translation}
            onRsvp={(verses) =>
              setRsvp({ title: mp.first, subtitle: "Morning Prayer · First Lesson", verses })
            }
          />
          <LessonCard
            heading="The Second Lesson"
            reference={mp.second}
            translation={store.translation}
            onRsvp={(verses) =>
              setRsvp({ title: mp.second, subtitle: "Morning Prayer · Second Lesson", verses })
            }
          />
        </section>

        <section>
          <p className="flex items-center justify-center gap-2 font-ui text-xs tracking-widest uppercase text-rubric mb-4">
            <Sunset className="size-4" />
            Evening Prayer
          </p>
          <LessonCard
            heading="The First Lesson"
            reference={ep.first}
            translation={store.translation}
            onRsvp={(verses) =>
              setRsvp({ title: ep.first, subtitle: "Evening Prayer · First Lesson", verses })
            }
          />
          <LessonCard
            heading="The Second Lesson"
            reference={ep.second}
            translation={store.translation}
            onRsvp={(verses) =>
              setRsvp({ title: ep.second, subtitle: "Evening Prayer · Second Lesson", verses })
            }
          />
        </section>
      </main>

      <RsvpReader
        open={!!rsvp}
        onClose={() => setRsvp(null)}
        title={rsvp?.title ?? ""}
        subtitle={rsvp?.subtitle ?? ""}
        verses={rsvp?.verses ?? []}
      />
    </>
  );
}
