import { RsvpLaunch } from "@/components/rsvp/RsvpLaunch";
import { Notice } from "@/components/ui/notice";
import { VerseList } from "@/components/ui/verse-list";
import { lessonNeedKey } from "@/lib/office/print-plan";
import type { PreloadedOfficeContent } from "@/lib/office/print-preload";
import type { Translation } from "@/lib/office/types";
import { useLesson } from "@/lib/office/use-lesson";
import { useUiStore } from "@/lib/ui-store";

export function ScriptureLesson({
  id,
  heading,
  reference,
  translation,
  preloaded,
  printMode = false,
}: {
  id: string;
  heading: string;
  reference: string;
  translation: Translation;
  preloaded?: PreloadedOfficeContent;
  printMode?: boolean;
}) {
  const openRsvp = useUiStore((s) => s.openRsvp);
  const lesson = useLesson(preloaded ? "" : reference, translation);
  const key = preloaded ? lessonNeedKey(reference, translation) : "";
  const ready = preloaded ? preloaded.lessons.has(key) : lesson.state === "ready";
  const failed = preloaded ? preloaded.failedLessons.has(key) : lesson.state === "failed";
  const verses = preloaded
    ? (preloaded.lessons.get(key) ?? [])
    : lesson.state === "ready"
      ? lesson.value
      : [];

  return (
    <section className="my-8 md:my-10 print:my-8" id={printMode ? undefined : id}>
      <div className="mb-3 flex items-center justify-between gap-3 md:mb-4 print:mb-3 print:block print-keep-next">
        <div className="min-w-0">
          <h3 className="font-display text-lg">{heading}</h3>
          <p className="font-ui text-sm text-muted">{reference}</p>
        </div>
        {printMode ? null : (
          <RsvpLaunch
            className="shrink-0"
            disabled={!verses.length}
            onClick={() => openRsvp({ title: reference, subtitle: heading, verses })}
          />
        )}
      </div>
      <VerseList look="lesson" verses={verses} />
      {failed ? (
        <Notice failed>
          This lesson could not be loaded. It may not be saved for offline use yet.
        </Notice>
      ) : ready && !verses.length ? (
        <Notice>The appointed passage could not be found in this translation.</Notice>
      ) : null}
    </section>
  );
}
