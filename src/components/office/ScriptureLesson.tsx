import { RsvpLaunch } from "@/components/rsvp/RsvpLaunch";
import { Notice } from "@/components/ui/notice";
import { VerseList } from "@/components/ui/verse-list";
import type { Translation } from "@/lib/office/types";
import { useLesson } from "@/lib/office/use-lesson";
import { useUiStore } from "@/lib/ui-store";

export function ScriptureLesson({
  id,
  heading,
  reference,
  translation,
}: {
  id: string;
  heading: string;
  reference: string;
  translation: Translation;
}) {
  const openRsvp = useUiStore((s) => s.openRsvp);
  const lesson = useLesson(reference, translation);
  const verses = lesson.state === "ready" ? lesson.value : [];

  return (
    <section className="my-8" id={id}>
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <h3 className="font-display text-lg">{heading}</h3>
          <p className="font-ui text-sm text-muted">{reference}</p>
        </div>
        <RsvpLaunch
          disabled={!verses.length}
          onClick={() => openRsvp({ title: reference, subtitle: heading, verses })}
        />
      </div>
      <VerseList look="lesson" verses={verses} />
      {lesson.state === "failed" ? (
        <Notice failed>This lesson could not be loaded. It may not be saved for offline use yet.</Notice>
      ) : lesson.state === "ready" && !verses.length ? (
        <Notice>The appointed passage could not be found in this translation.</Notice>
      ) : null}
    </section>
  );
}
