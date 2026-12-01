import { marianAnthem } from "@/data/marian";
import type { OfficeId } from "@/lib/office/types";
import { Rubric } from "./Rubric";

export function MarianAnthem({ date, office }: { date: Date; office: OfficeId }) {
  const anthem = marianAnthem(date, office);
  if (!anthem) {
    return (
      <Rubric>
        The anthem of the Blessed Virgin Mary is not said from Maundy Thursday until Evening Prayer on Easter Even.
      </Rubric>
    );
  }
  return (
    <section className="my-8" id="marian-anthem">
      <Rubric>{anthem.season}</Rubric>
      <h3 className="mb-3 text-center font-display text-lg">{anthem.title}</h3>
      <p className="drop whitespace-pre-wrap">{anthem.text}</p>
      <div className="my-4">
        <p>V. {anthem.versicle}</p>
        <p className="mt-1 italic text-ink-soft">R. {anthem.response}</p>
      </div>
      <p className="my-3">Let us pray.</p>
      <p className="drop whitespace-pre-wrap">{anthem.collect}</p>
    </section>
  );
}
